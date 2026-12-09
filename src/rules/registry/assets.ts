import { assetMissing } from '../assets/asset-missing.js'
import { assetFullPackageFlag, assetRtpCodepage, assetRtpDependency } from '../assets/asset-rtp.js'
import type { Rule } from '../types.js'

export const ASSET_RULES: readonly Rule[] = [
  assetMissing,
  assetRtpDependency,
  assetRtpCodepage,
  assetFullPackageFlag,
]
