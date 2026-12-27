import { env } from 'cloudflare:workers';
export interface Config {DB:D1Database;FILES:R2Bucket;OPENAI_API_KEY?:string;OPENAI_MODEL?:string;TWILIO_ACCOUNT_SID?:string;TWILIO_AUTH_TOKEN?:string;TWILIO_SENDER?:string;TWILIO_CONTENT_SID?:string;OWNER_WHATSAPP?:string;OWNER_OPT_IN?:string;OWNER_ACCESS_KEY?:string;PUBLIC_ORIGIN?:string;DEV_SIMULATOR?:string;NOTIFY_WEBHOOK_URL?:string}
export const config=()=>env as unknown as Config;
export const db=()=>config().DB;
export const sql=(q:string,...values:unknown[])=>db().prepare(q).bind(...values);
export const now=()=>Date.now();
export const uid=()=>crypto.randomUUID();
export type Conversation={id:string;code:string;session_hash:string;state:'AI_ACTIVE'|'HANDOFF_PENDING'|'HUMAN_ACTIVE'|'CLOSED';summary:string;contact:string;generation:string|null;generation_at:number|null;expires_at:number};
export type Message={id:string;conversation_id:string;role:string;body:string;created_at:number};
export type Delivery={id:string;conversation_id:string;body:string;provider_id:string|null;status:string;attempts:number};
export async function snapshot(c:Conversation){const [messages,files,notifications]=await Promise.all([sql('SELECT * FROM messages WHERE conversation_id=? ORDER BY created_at,rowid',c.id).all(),sql('SELECT id,name,type,size FROM attachments WHERE conversation_id=? ORDER BY created_at',c.id).all(),sql('SELECT id,status FROM deliveries WHERE conversation_id=? ORDER BY created_at',c.id).all()]);return {conversation:{id:c.id,code:c.code,state:c.state,summary:c.summary,contact:c.contact},messages:messages.results,files:files.results,notifications:notifications.results};}
export const conversation=(id:string)=>sql('SELECT * FROM conversations WHERE id=?',id).first<Conversation>();
