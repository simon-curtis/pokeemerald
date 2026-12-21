import type { Peer } from '../app/api'

const places: Readonly<Record<Peer['page'], string>> = { map: 'editing', script: 'editing scripts', play: 'playing' }

function peerColor(user: string) {
  const hash = [...user].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 7)
  return `hsl(${hash} 85% 60%)`
}

function whereabouts(peer: Peer) {
  return `${peer.user} is ${places[peer.page]}${peer.map ? ` ${peer.map}` : ''}`
}

function PeerDot({ peer }: { peer: Peer }) {
  return <span title={whereabouts(peer)} className="size-2 shrink-0 rounded-full" style={{ background: peerColor(peer.user) }} />
}

function PeerAvatars({ peers, onVisit }: { peers: readonly Peer[]; onVisit: (peer: Peer) => void }) {
  if (peers.length === 0) return null
  return (
    <div role="group" aria-label="Others here" className="flex items-center -space-x-1">
      {peers.map((peer) => (
        <button
          key={peer.client}
          type="button"
          title={whereabouts(peer)}
          aria-label={whereabouts(peer)}
          disabled={peer.page !== 'map' || !peer.map}
          onClick={() => onVisit(peer)}
          className="grid size-6 cursor-pointer place-items-center rounded-full border-2 border-panel text-[11px] font-semibold text-black uppercase outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default"
          style={{ background: peerColor(peer.user) }}
        >
          {peer.user.charAt(0)}
        </button>
      ))}
    </div>
  )
}

export { PeerAvatars, PeerDot, peerColor, whereabouts }
