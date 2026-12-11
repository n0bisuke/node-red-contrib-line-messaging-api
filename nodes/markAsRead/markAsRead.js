module.exports = (RED) => {
    'use strict';

    const line = require('@line/bot-sdk');
    const resolveLineConfig = require('../_common/resolveLineConfig.js');

    const main = function(config){
        const node = this;
        RED.nodes.createNode(node, config);

        const lineconfig = resolveLineConfig(RED, node, config);
        if (!lineconfig) {
            return;
        }
        const client = new line.messagingApi.MessagingApiClient(lineconfig);

        // ユーザーが送信したメッセージを既読にする
        node.on('input', async(msg, send, done) =>  {
            node.status({});
            const markAsReadToken = msg.line?.event?.message?.markAsReadToken;

            // markAsReadTokenはmessageイベントにのみ存在する。無い種別は何もせず素通し
            if (!markAsReadToken) {
                node.status({ fill: 'yellow', shape: 'ring', text: 'skipped: no token' });
                node.warn('markAsReadToken not found in this event (only message events have one). Skipping mark-as-read.');
                send(msg);
                done();
                return;
            }

            try {
                const res = await client.markMessagesAsReadByToken({ markAsReadToken: markAsReadToken });

                // 成功時は空レスポンス({}またはnull)が返る。nullは空ボディなので正常扱い
                if (res && Object.keys(res).length !== 0) {
                    throw new Error('Marked as read failed.');
                }
                node.status({ fill: 'green', shape: 'dot', text: '✓ marked as read' });
                send(msg);
                done();
            } catch (error) {
                // 既読に失敗してもフロー全体は継続させる(payloadは壊さずエラー情報のみ後段に渡す)
                const message = error.body ?? error.message;
                node.status({ fill: 'red', shape: 'ring', text: '✗ ' + String(message).split('\n')[0].slice(0, 30) });
                msg.line = msg.line || {};
                msg.line.markAsReadError = error.body ?? error.message;
                node.error(error.body ?? error.message, msg);
                send(msg);
                done(error);
            }
        });
    }

    RED.nodes.registerType("markAsRead", main);
}
