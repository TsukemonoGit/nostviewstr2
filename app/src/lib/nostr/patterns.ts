export const NPUB = /^npub1[a-z0-9]{58}$/; // 固定長
export const NPROFILE = /^nprofile1[a-z0-9]{6,}$/;
export const NOTE = /^note1[a-z0-9]{58}$/; // 固定長
export const NEVENT = /^nevent1[a-z0-9]{6,}$/;
export const NADDR = /^naddr1[a-z0-9]{6,}$/;
export const KIND = /^(0|[1-9]\d{0,4})$/; // 上限65535は別途チェック
/* kind番号の最大値です。NIP-01で、kind は0〜65535の整数と定められています。

65535は16ビット符号なし整数の最大値（2¹⁶ − 1）です。正規表現 KIND は5桁（99999）まで通すため、Number(param) <= 65535 で超過分を除外しています。 */
