import { createContext } from 'react';

// 지금 쓰는 사람 · 맥락 고치기 · 댓글 달기 (Wow가 내려줌)
export const WowCtx = createContext({ me: '', edit: null, reply: null });
