module.exports = (RED) => {
    'use strict';

    const line = require('@line/bot-sdk');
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
            // 送信先の解決順: msg.targetId → ノード設定 → autoTargetオン時はWebhook元の送信者
            const userId = msg.targetId || node.credentials.targetId
                || (config.autoTarget && msg.line && msg.line.event && msg.line.event.source
                    ? (msg.line.event.source.userId || msg.line.event.source.groupId || msg.line.event.source.roomId)
                    : undefined);

            if (!userId) {
                done(new Error('targetId not found. Set User ID / Group ID on the node, send msg.targetId, or enable "Auto send to webhook source".'));
                return;
            }

            try {
                const res = await client.pushMessage({
                    to: userId,
                    messages: [{
                        type: 'text',
                        text: msg.payload,
                    }],
                });

                msg.payload = res;
                send(msg);
                done();
            } catch (error) {
                console.log(error);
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