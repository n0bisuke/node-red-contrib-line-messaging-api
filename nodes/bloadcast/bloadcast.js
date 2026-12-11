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

        node.on('input', async (msg, send, done) => {

            try {
                const res = await client.broadcast({
                    messages: [{
                        type: 'text',
                        text: msg.payload,
                    }],
                });
                
                const output = {
                    status: `success`,
                    res: res
                };

                msg.payload = output;
                send(msg);
                done();
            } catch (error) {
                console.log(error);
                done(error);
            }
        });
    }

    RED.nodes.registerType("BloadcastMessage", main);
}
