/**
 * 共通: lineConfig(チャネルシークレット/アクセストークン)の解決ヘルパー
 *
 * 解決順:
 *   1. リポジトリ直下の env.js (ローカル開発用のオーバーライド。パッケージには同梱しない)
 *   2. lineConfig設定ノード(config.lineConfigプロパティ)
 *
 * 解決できない場合は node.error を出し、null を返す。呼び出し側はnullなら処理を中断すること。
 */
module.exports = function resolveLineConfig(RED, node, config) {
    try {
        const lineconfig = require('../../env');
        return lineconfig;
    } catch (error) {
        const lineConfigNode = RED.nodes.getNode(config.lineConfig);

        if (!lineConfigNode) {
            node.status({ fill: 'red', shape: 'ring', text: 'LINE Bot settings not connected' });
            node.error('lineConfig node is not connected. Connect a LINE Bot設定 node.');
            return null;
        }

        const lineconfig = {
            channelSecret: lineConfigNode.credentials.LineChannelSecret,
            channelAccessToken: lineConfigNode.credentials.LineChannelAccessToken
        };

        if (!lineconfig.channelAccessToken) {
            node.status({ fill: 'red', shape: 'ring', text: 'LINE token not found' });
            node.error('LINE token not found. Set the Channel Access Token in the LINE Bot設定 node.');
            return null;
        }

        return lineconfig;
    }
};
