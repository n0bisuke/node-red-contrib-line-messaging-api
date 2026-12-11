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

        // ここでLINE APIを呼び出す処理
        node.on('input', async(msg, send, done) =>  {
            node.status({});

            try {
                const res = await client.getBotInfo();
                msg.payload = res;
                send(msg);
                done();
            } catch (error) {
                console.error(error.body);
                node.error(error.body, msg);
                done(error);
            }
        });
    }

    RED.nodes.registerType("getBotInfo", main);
}
