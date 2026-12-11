module.exports = (RED) => {
    'use strict';

    const line = require('@line/bot-sdk');
    const fs = require('node:fs/promises');
    const node_os = require('node:os');
    const node_path = require('node:path');

    const main = function(config){
        const node = this;
        RED.nodes.createNode(node, config);

        let lineconfig = {};
        try {
            lineconfig = require('../../env');
        } catch (error) {
            node.lineConfig = RED.nodes.getNode(config.lineConfig); //共通のlineConfigを取得

            lineconfig = {
                channelSecret: node.lineConfig.credentials.LineChannelSecret,
                channelAccessToken: node.lineConfig.credentials.LineChannelAccessToken
            };
        }
        if(lineconfig.channelAccessToken === undefined || lineconfig.channelAccessToken === '') {
            console.error('LINE token not found');
            return;
        }

        // https://api-data.line.me 向けのBlobクライアント (メディア取得用)
        const client = new line.messagingApi.MessagingApiBlobClient({
            channelAccessToken: lineconfig.channelAccessToken
        });

        // v11のgetMessageContentはNode.jsのReadable(node:stream)を返す。
        // 念のためWebのReadableStreamも受けられるように両対応でBuffer化する
        const streamToBuffer = async (stream) => {
            const chunks = [];
            if (typeof stream.getReader === 'function') {
                // Web ReadableStream
                const reader = stream.getReader();
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                }
            } else {
                // Node.js Readable
                for await (const chunk of stream) {
                    chunks.push(chunk);
                }
            }
            return Buffer.concat(chunks);
        };

        node.on('input', async (msg, send, done) => {
            node.status({}); // 前回のステータス表示をクリア
            // メッセージIDの取得: 新仕様のWebhookイベントを優先、なければ msg.messageId / 文字列payload
            const messageId = (msg.line && msg.line.event && msg.line.event.message && msg.line.event.message.id)
                || msg.messageId
                || (typeof msg.payload === 'string' ? msg.payload : undefined);

            if (!messageId) {
                done(new Error('messageId not found. msg.line.event.message.id or msg.messageId or msg.payload(string) required.'));
                return;
            }

            // コンテンツが存在しない種別(text/sticker/location/... )は即エラーにする
            const messageType = (msg.line && msg.line.event && msg.line.event.message && msg.line.event.message.type) || undefined;
            const CONTENT_TYPES = ['image', 'video', 'audio', 'file'];
            if (messageType && !CONTENT_TYPES.includes(messageType)) {
                done(new Error(`message type "${messageType}" has no message content to retrieve. (supported: image, video, audio, file)`));
                return;
            }

            try {
                // このパッケージのメタデータは msg.line 配下に集約(webhook新仕様にない駆動パスでも成立させる)
                msg.line = msg.line || {};

                const res = await client.getMessageContentWithHttpInfo(messageId);
                const contentType = res.httpResponse.headers && res.httpResponse.headers.get('content-type');

                msg.payload = await streamToBuffer(res.body);
                let mimeType = '';
                if (contentType) {
                    msg.line.contentType = contentType;
                    mimeType = contentType.split(';')[0].trim().toLowerCase();
                }

                // 振り分け用: 取得コンテンツの種別
                // LINEイベントの種別を優先し、無い場合はContent-Typeから推定する
                if (mimeType.startsWith('image/')) {
                    msg.line.filetype = 'image';
                } else if (mimeType.startsWith('video/')) {
                    msg.line.filetype = 'video';
                } else if (mimeType.startsWith('audio/')) {
                    msg.line.filetype = 'audio';
                } else {
                    msg.line.filetype = 'file';
                }
                msg.line.filetype = messageType || msg.line.filetype; // イベント種別(image/video/audio/file)を優先

                // サイズ(バイト)
                msg.line.fileSize = msg.payload.length;
                const sizeText = msg.line.fileSize >= 1024 * 1024
                    ? (msg.line.fileSize / (1024 * 1024)).toFixed(1) + 'MB'
                    : Math.round(msg.line.fileSize / 1024) + 'KB';
                node.status({ text: `${msg.line.filetype} ${sizeText}` });

                //ファイル名: LINEイベントに添付のfileName(file型)を最優先、なければ拡張子推測でmessageId+拡張子
                const extMap = {
                    'image/jpeg': 'jpg',
                    'image/png': 'png',
                    'image/gif': 'gif',
                    'video/mp4': 'mp4',
                    'audio/x-m4a': 'm4a',
                    'audio/m4a': 'm4a',
                    'audio/mpeg': 'mp3',
                    'audio/wav': 'wav',
                    'audio/x-wave': 'wav',
                    'application/pdf': 'pdf',
                };
                msg.filename = (messageType && msg.line.event && msg.line.event.message && msg.line.event.message.fileName)
                    || `${messageId}.${extMap[mimeType] || 'bin'}`;
                msg.line.fileName = msg.filename;

                // 出力形式: buffer(既定) / base64 / file
                const outputType = config.outputType || 'buffer';
                try {
                    if (outputType === 'file') {
                        let savePath = config.filePath;
                        if (savePath) {
                            // ディレクトリが指定された場合は自動でファイル名を補完する
                            if (savePath.endsWith('/') || savePath.endsWith('\\')) {
                                savePath = node_path.join(savePath, msg.filename);
                            } else {
                                try {
                                    const st = await fs.stat(savePath);
                                    if (st.isDirectory()) {
                                        savePath = node_path.join(savePath, msg.filename);
                                    }
                                } catch (_) { /* 存在しない→ファイルパスとして扱う */ }
                            }
                        } else {
                            savePath = node_path.join(node_os.tmpdir(), msg.filename);
                        }
                        const dir = node_path.dirname(savePath);
                        await fs.mkdir(dir, { recursive: true });
                        await fs.writeFile(savePath, msg.payload);
                        msg.line.filePath = savePath;
                        msg.payload = savePath; // 保存先パスをpayloadに載せる(後続のfile/httpノードで扱いやすい)
                    } else if (outputType === 'base64') {
                        msg.line.buffer = msg.payload; // 元のBufferも名前空間内で保持
                        msg.payload = msg.payload.toString('base64');
                    }
                } catch (writeError) {
                    done(new Error(`Failed to write file: ${writeError.message}`));
                    return;
                }

                send(msg);
                done();
            } catch (error) {
                console.error(error);
                msg.payload = error.body ?? error.message;
                node.error('コンテンツの取得に失敗しました', msg);
                send(msg);
                done(error);
            }
        });
    }

    RED.nodes.registerType("getMessageContent", main);
}
