// Keep a bounded, in-memory index for watch requests that carry only an ID.
const known = new Set();
function remember(id) {
  if (!id) return;
  known.add(id);
  if (known.size > 2000) known.delete(known.values().next().value);
}

function shortItem(item) {
  if (!item || typeof item !== 'object') return false;
  const tile = item.tileRenderer || item.lockupViewModel || item.videoRenderer ||
    item.gridVideoRenderer || item.guideEntryRenderer || item.tabRenderer ||
    item.shelfRenderer || item.reelItemRenderer || item.shortsLockupViewModel || item;
  const cmd = tile.onSelectCommand || tile.navigationEndpoint || tile.endpoint || tile.command || tile;
  const reel = cmd.reelWatchEndpoint || cmd.innertubeCommand?.reelWatchEndpoint;
  const id = reel?.videoId || cmd.watchEndpoint?.videoId || tile.videoId || tile.contentId;
  const url = cmd.commandMetadata?.webCommandMetadata?.url || cmd.urlEndpoint?.url;
  if (reel || item.reelShelfRenderer || item.reelItemRenderer || item.shortsLockupViewModel ||
      tile.contentType === 'LOCKUP_CONTENT_TYPE_SHORT' ||
      /_SHORTS?$/.test(tile.tvhtml5ShelfRendererType || tile.tvhtml5TileRendererType || '') ||
      tile.icon?.iconType === 'YOUTUBE_SHORTS_FILL_24' ||
      cmd.browseEndpoint?.browseId === 'FEshorts' || /^\/shorts(?:\/|$)/.test(url || '') ||
      tile.thumbnailOverlays?.some?.(o => o.thumbnailOverlayTimeStatusRenderer?.style === 'SHORTS')) {
    remember(id);
    return true;
  }
  return known.has(id);
}

export function filterShorts(root, route = '') {
  if (!root || typeof root !== 'object') return root;
  const stack = [root];
  const seen = new WeakSet();
  while (stack.length) {
    const obj = stack.pop();
    if (!obj || typeof obj !== 'object' || seen.has(obj)) continue;
    seen.add(obj);
    if (Array.isArray(obj)) {
      for (let i = obj.length - 1; i >= 0; i--) {
        if (shortItem(obj[i])) obj.splice(i, 1);
        else stack.push(obj[i]);
      }
    } else {
      for (const key of Object.keys(obj)) {
        if (typeof obj[key] === 'object') stack.push(obj[key]);
      }
    }
  }
  const details = root.videoDetails;
  if (!details) return root;
  const id = details.videoId;
  const match = route.match(/(?:^|[#/])shorts\/([\w-]+)/);
  const canonical = root.microformat?.playerMicroformatRenderer?.canonicalUrl || '';
  if (known.has(id) || details.isShort === true || details.isShorts === true ||
      (id && match?.[1] === id) || /^https?:\/\/(?:www\.)?youtube\.com\/shorts\//.test(canonical)) {
    remember(id);
    delete root.streamingData;
    root.playabilityStatus = { status: 'UNPLAYABLE', reason: 'Shorts bloqueados pelo controle parental.' };
  }
  return root;
}
