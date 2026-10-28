import {getStore} from '@netlify/blobs';
import {blobAdapter} from './oya-api.mjs';
import {sendDuePush} from '../../server/push.mjs';
export default async()=>Response.json(await sendDuePush(blobAdapter(getStore({name:'oya-market-run-v1',consistency:'strong'}))));
export const config={schedule:'0 * * * *'};
