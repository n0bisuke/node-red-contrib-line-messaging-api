module.exports = (RED) => {
    'use strict';

    const line = require('@line/bot-sdk');
    const { describePayload, shortError, maskId } = require('../_common/nodeStatus.js');
    const main = function(config){
        const node = this;
        RED.nodes.createNode(node, config);

        let lineconfig;
        try {
            lineconfig = require('../../env');
        } catch (error) {
            lineconfig = { channelSecret: node.credentials.channelSecret, channelAccessToken: node.credentials.channelAccessToken};
        }

        if(lineconfig.channelSecret === '' || lineconfig.channelAccessToken === '') {
            this.error(RED._("token not found"));
        }

        const client = new line.messagingApi.MessagingApiClient(lineconfig);

        node.on('input', async (msg, send, done) => {
            node.status({});
            // 送信先の解決順: msg.targetId → ノード設定 → autoTargetオン時はWebhook元の送信者
            let userId = msg.targetId || node.credentials.targetId;
            let autoResolved = false;
            if (!userId && config.autoTarget && msg.line && msg.line.event && msg.line.event.source) {
                const source = msg.line.event.source;
                userId = source.userId || source.groupId || source.roomId;
                autoResolved = true;
            }

            if (!userId) {
                done(new Error('targetId not found. Set User ID / Group ID on the node, send msg.targetId, or enable "Auto send to webhook source".'));
                return;
            }

            try {
                const sent = msg.payload;
                const result = await client.pushMessage({
                    to: userId,
                    messages: [{
                        type: 'text',
                        text: msg.payload,
                    }],
                });

                // msg.payloadは送信内容のまま保持し、LINEの応答ボディと宛先はmsg.lineに入れる
                msg.line = msg.line || {};
                msg.line.response = result;
                msg.line.sentTo = userId;
                node.status({ fill: 'green', shape: 'dot', text: '✓ ' + describePayload(sent) + ' → ' + maskId(userId) + (autoResolved ? ' (sender)' : '') });
                send(msg);
                done();
            } catch (error) {
                console.log(error);
                node.status({ fill: 'red', shape: 'ring', text: shortError(error) });
                done(error);
            }
        });
    }

    RED.nodes.registerType("PushMessage", main, {
        credentials: {
            channelSecret: {type:"password"},
            channelAccessToken: {type:"password"},
            targetId: {type:"password"},
        },
    });
}