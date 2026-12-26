import { DurableObject } from 'cloudflare:workers';
import { BOARD_ID, MAX_BYTES, emptyBoard, parseBoard, type BoardState } from './board.ts';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** One scoreboard: holds its state and tells every open screen when it changes. */
export class Board extends DurableObject<Env> {
  async read(): Promise<BoardState> {
    return (await this.ctx.storage.get<BoardState>('board')) ?? emptyBoard();
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') === 'websocket') {
      const { 0: client, 1: server } = new WebSocketPair();
      this.ctx.acceptWebSocket(server);
      this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
      server.send(JSON.stringify(await this.read()));
      return new Response(null, { status: 101, webSocket: client });
    }
    if (request.method === 'GET') return json(await this.read());

    const raw = await request.text();
    if (raw.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
    let body: { base?: unknown; board?: unknown };
    try { body = JSON.parse(raw) ?? {}; } catch { return json({ error: 'bad_json' }, 400); }
    const next = parseBoard(body.board);
    if (!next) return json({ error: 'bad_board' }, 400);

    // A save says which version it was made from, so two phones can never overwrite each other.
    const current = await this.read();
    if (body.base !== current.rev) return json({ error: 'conflict', board: current }, 409);
    const saved: BoardState = { rev: current.rev + 1, ...next };
    await this.ctx.storage.put('board', saved);
    const message = JSON.stringify(saved);
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(message); } catch { /* already closing */ } }
    return json(saved);
  }

  override webSocketMessage() {}
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const [, , boards, id, live, extra] = url.pathname.split('/');
    if (boards !== 'boards' || !BOARD_ID.test(id ?? '') || extra !== undefined) return json({ error: 'not_found' }, 404);

    const socket = request.headers.get('Upgrade') === 'websocket';
    if (live === 'live') {
      if (!socket) return json({ error: 'expected_websocket' }, 426);
      if (request.headers.get('Origin') !== url.origin) return json({ error: 'forbidden' }, 403);
    } else if (live !== undefined || socket) return json({ error: 'not_found' }, 404);
    else if (request.method === 'PUT') {
      if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BYTES) return json({ error: 'too_large' }, 413);
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'expected_json' }, 415);
    } else if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);

    return env.BOARDS.get(env.BOARDS.idFromName(id!)).fetch(request);
  },
} satisfies ExportedHandler<Env>;
