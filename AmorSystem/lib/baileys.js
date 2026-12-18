/**
 * =====================================================================
 *   lib/baileys.js — Wrapper import Baileys untuk The Daxx Life
 *   Terintegrasi penuh dengan @daxxcloud/baileys (tanpa banner ganda).
 *   Credits: OvaL (wrapper unwrap pattern) & The Daxx Life
 * =====================================================================
 */
'use strict'

let ns = {}
try {
  ns = require('@whiskeysockets/baileys')
} catch {
  try {
    ns = require('@daxxcloud/baileys')
  } catch {
    try {
      ns = require('@404oval/baileys')
    } catch {
      ns = require('./baileys-compat')
    }
  }
}

let B = { ...ns }
let cur = ns.default
for (let i = 0; i < 3 && cur && (typeof cur === 'object' || typeof cur === 'function'); i++) {
  B = { ...cur, ...B }
  cur = cur.default === cur ? null : cur.default
}

const makeWASocket =
  B.makeWASocket || (typeof ns.default === 'function' ? ns.default : undefined)
const proto = B.proto || B.WAProto

module.exports = {
  ...B,
  default: makeWASocket || B,
  makeWASocket,
  proto,
  useMultiFileAuthState: B.useMultiFileAuthState,
  DisconnectReason: B.DisconnectReason,
  downloadMediaMessage: B.downloadMediaMessage,
  downloadContentFromMessage: B.downloadContentFromMessage,
  getContentType: B.getContentType,
  generateWAMessageFromContent: B.generateWAMessageFromContent,
  prepareWAMessageMedia: B.prepareWAMessageMedia,
  generateMessageIDV2: B.generateMessageIDV2,
  sendNewsletterStatus: B.sendNewsletterStatus,
  newsletterCanPostStatus: B.newsletterCanPostStatus ?? null,
  getNewsletterStatuses: B.getNewsletterStatuses,
  sendNewsletterStatusReaction: B.sendNewsletterStatusReaction ?? null,
  revokeNewsletterStatus: B.revokeNewsletterStatus ?? null,
  getNewsletterStatusUpdates: B.getNewsletterStatusUpdates ?? null
}
