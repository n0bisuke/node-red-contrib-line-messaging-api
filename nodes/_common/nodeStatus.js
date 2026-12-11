/**
 * 共通: ノードステータス表示ユーティリティ
 * - キャンバス上に1行(20〜30字以内)の要約を表示する
 * - userIdなどの個別IDは末尾4桁のみ出す(プライバシー配慮)
 */

function describePayload(payload) {
    if (Buffer.isBuffer(payload)) {
        return 'buffer ' + Math.round(payload.length / 1024) + 'KB';
    }
    if (Array.isArray(payload)) {
        const types = payload.slice(0, 3).map((m) => (m && m.type) || 'unknown').join(', ');
        return payload.length + ' messages: ' + types + (payload.length > 3 ? '…' : '');
    }
    if (payload && typeof payload === 'object' && payload.type) {
        return payload.type;
    }
    if (payload === undefined || payload === null || payload === '') {
        return '(no payload)';
    }
    return 'text ' + String(payload).length + ' chars';
}

function shortError(error) {
    let text = (error && (error.body ?? error.message)) || String(error);
    if (typeof text !== 'string') {
        text = JSON.stringify(text);
    }
    text = text.split('\n')[0].slice(0, 30);
    if (error && error.status) {
        text = error.status + ' ' + text;
    }
    return text;
}

function maskId(userId) {
    return userId && userId.length > 4 ? '…' + String(userId).slice(-4) : userId;
}

module.exports = { describePayload, shortError, maskId };
