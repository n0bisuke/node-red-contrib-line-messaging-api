module.exports = (RED) => {
    'use strict';

    const line = require('@line/bot-sdk');
    const { describePayload, shortError } = require('../../_common/nodeStatus.js');
    const main = function(config){
        const node = this;
        RED.nodes.createNode(node, config);

        let lineconfig;
        try {
            lineconfig = require('../../../env');
        } catch (error) {
            try {
                node.lineConfig = RED.nodes.getNode(config.lineConfig); //共通のlineConfigを取得
                lineconfig = { 
                    channelSecret: node.lineConfig.credentials.LineChannelSecret,
                    channelAccessToken: node.lineConfig.credentials.LineChannelAccessToken
                };
                // console.log(`---共通lineConfigから---`);
            } catch (error) {
                lineconfig = { 
                    channelSecret: node.credentials.channelSecret,
                    channelAccessToken: node.credentials.channelAccessToken
                };
                console.log(`---個別の設定から---`);
            }
        }

        if (lineconfig.channelSecret === '' || lineconfig.channelAccessToken === '') {
            this.error(RED._('LINE token not found'));
        }

        const client = new line.messagingApi.MessagingApiClient(lineconfig);

        // 旧仕様
        const handleEvent = (event) => {
            if (event.type !== 'message') {
                return Promise.resolve(null);
            }

            if (event.message.type === 'text') {
                return client.replyMessage({
                    replyToken: event.replyToken,
                    messages: [{
                        type: 'text',
                        text: config.replyMessage || event.message.text // 実際に返信の言葉を入れる箇所
                    }]
                });
            } else if (event.message.type === 'flex') {
                const message_text = event.message.altText;

                return client.replyMessage({
                    replyToken: event.replyToken,
                    messages: [{
                        type: 'flex',
                        altText: message_text,
                        contents: event.message.text
                    }]
                });
            } else if (event.message.type === 'image') {
                return client.replyMessage({
                    replyToken: event.replyToken,
                    messages: [{
                        type: 'image',
                        originalContentUrl: event.message.originalContentUrl,
                        previewImageUrl: event.message.previewImageUrl || event.message.originalContentUrl
                    }]
                });
            } else {
                return Promise.resolve(null);
            }
        }

        // 新仕様
        const reply = async (msg) => {
            // console.log(typeof msg.payload, msg.payload);
            if (!msg.line || !msg.line.event || !msg.line.event.type) {
                throw 'no valid LINE event found within msg';
            } else if (!msg.line.event.replyToken) {
                throw 'no replyable LINE event received';
            } else if (!msg.payload) {
                throw 'reply content (msg.payload) is empty';
            } else if (Buffer.isBuffer(msg.payload)) {
                // バイナリ(Buffer)はテキスト化してString化すると巨大になり400になるのでここで中止する
                throw 'msg.payload is Binary (Buffer). Cannot reply with binary content. Use e.g. a template or specify text.';
            } else if(typeof msg.payload === 'object' && Array.isArray(msg.payload) && msg.payload.length !== 0 && msg.payload[0].type){
                // payloadが配列かつメッセージオブジェクトが中身の場合
                return client.replyMessage({
                    replyToken: msg.line.event.replyToken,
                    messages: msg.payload
                });
            }
            else if (typeof msg.payload === 'object' && msg.payload.type) {
                // payloadが単体のメッセージオブジェクトの場合
                return client.replyMessage({
                    replyToken: msg.line.event.replyToken,
                    messages: [msg.payload]
                });
            } else {
                // payloadがそれ以外なら強制的に文字列に変換しテキストメッセージ扱いで送信する
                return client.replyMessage({
                    replyToken: msg.line.event.replyToken,
                    messages: [{
                        type: 'text',
                        text: config.replyMessage || String(msg.payload)
                    }]
                });
            }
        }

        node.on('input', async (msg, send, done) => {
            node.status({});
            if (msg.line && msg.line.event) {
                // 新仕様
                const sent = msg.payload;
                try {
                    // msg.payloadは送信内容のまま保持し、LINEの応答ボディはmsg.line.responseに入れる
                    const result = await reply(msg);
                    msg.line = msg.line || {};
                    msg.line.response = result;
                    node.status({ fill: 'green', shape: 'dot', text: '✓ ' + describePayload(sent) });
                    send(msg); //次のノードへ
                    done();
                } catch (err) {
                    console.warn(err);
                    node.status({ fill: 'red', shape: 'ring', text: shortError(err) });
                    done(err);
                }
            } else if (msg.payload.events) {
                // 旧仕様
                Promise
                    .all(msg.payload.events.map(handleEvent))
                    .then(result => {
                        // [{}]が返ってきてる
                        if (result.length === 1 && 0 === Object.keys(result[0]).length) {
                            result = { status: 200, message: 'Success' }
                        }
                        msg.payload = result;
                        node.status({ fill: 'green', shape: 'dot', text: '✓ ' + msg.payload.events.length + ' event(s) replied' });
                        send(msg);
                        done();
                    }).catch(err => {
                        console.log(err);
                        node.status({ fill: 'red', shape: 'ring', text: shortError(err) });
                        done(err);
                    });
            }
        });
    }

    RED.nodes.registerType('ReplyMessage_New', main, {
        credentials: {
            channelSecret: { type:'password' },
            channelAccessToken: { type:'password' },
        }
    });
}