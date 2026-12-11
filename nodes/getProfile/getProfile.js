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

            // 送信先のユーザーID解決:
            // 新仕様(Webhook)では msg.line.event.source.userId、
            // 後方互換で msg.payload.userId / msg.userId も受け付ける
            const source = msg.line && msg.line.event && msg.line.event.source;
            const userId = (source && source.userId)
                || (msg.payload && typeof msg.payload === 'object' && msg.payload.userId)
                || msg.userId;

            if (!userId) {
                done(new Error('userId not found. msg.line.event.source.userId, msg.payload.userId or msg.userId required.'));
                return;
            }

            try {
                // グループ/複人数チャットのイベントではグループ(複人数チャット)メンバーのプロフィールAPIを使用する
                if (source && source.type === 'group') {
                    msg.payload = await client.getGroupMemberProfile(source.groupId, userId);
                } else if (source && source.type === 'room') {
                    msg.payload = await client.getRoomMemberProfile(source.roomId, userId);
                } else {
                    msg.payload = await client.getProfile(userId);
                }
                send(msg);
                done();
            } catch (error) {
                console.error(error.body);
                node.error(error.body, msg);
                done(error);
            }
        });
    }

    RED.nodes.registerType("getProfile", main);
}
