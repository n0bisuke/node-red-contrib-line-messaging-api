module.exports = function(RED) {
    const line = require('@line/bot-sdk');

    function main(n) {
        RED.nodes.createNode(this, n);
        // コンフィグノードの初期化
    }

    RED.nodes.registerType("lineConfig", main, {
        defaults: {
            botName: { type: "text" }
        },
        credentials: {
            LineChannelSecret: { type: "text" },
            LineChannelAccessToken: { type: "text" }
        }
    });

    // Admin HTTP API 用のエンドポイント
    RED.httpAdmin.post('/line-config/bot-info', async function(req, res) {
        try {
            const channelSecret = req.body.channelSecret;
            const channelAccessToken = req.body.channelAccessToken;
            if (!channelSecret || !channelAccessToken) {
                return res.status(400).send(RED._("lineConfig.validation.channelSecretRequired") || "No channelSecret or channelAccessToken");
            }

            const client = new line.messagingApi.MessagingApiClient({
                channelAccessToken
            });

            const botInfo = await client.getBotInfo();

            // チャネルIDを取得(LINE Developersコンソールへのリンク用)
            // アクセストークン検証APIの client_id がチャネルIDに相当する
            let channelId = null;
            try {
                const tokenClient = new line.channelAccessToken.ChannelAccessTokenClient();
                const verified = await tokenClient.verifyChannelToken(channelAccessToken);
                if (verified && verified.client_id) {
                    channelId = verified.client_id;
                }
            } catch (e) {
                // チャネルIDが取得できない場合はリンクを表示しないだけにする
                console.warn("Failed to get channelId:", e instanceof Error ? e.message : e);
            }

            // botInfo.displayName, botInfo.pictureUrl などを含む
            return res.json({ botInfo, channelId });

        } catch (err) {
            console.error("Failed to getBotInfo:", err);
            res.status(500).send(err.message || RED._("lineConfig.message.fetchError") || "Failed to get botInfo");
        }
    });
}
