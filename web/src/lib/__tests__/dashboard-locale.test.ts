import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/locale-string',()=>import('../locale-string'));
vi.mock('@/lib/act-label',()=>import('../act-label'));
vi.mock('@/lib/request-state',()=>import('../request-state'));
vi.mock('@/lib/workspace',()=>import('../workspace'));
import { setActiveLocale } from '../locale-string';
import { activityDisplayLabel } from '../activity';
import { splitActLabel } from '../act-label';
import { approvedRequestBody, requestTitle } from '../../app/sexboard/_sexboard-helpers';
import type { RequestRecord } from '../types';
afterEach(()=>setActiveLocale('en'));
it('translates persisted event labels through canonical event identifiers',()=>{
 setActiveLocale('ru');
 const yes=activityDisplayLabel({resource:'request-board',action:'said_yes',actorName:'Tytyty1234im',label:'Tytyty1234im said yes'});
 expect(yes).toContain('Tytyty1234im');expect(yes).not.toContain('said yes');
 expect(activityDisplayLabel({resource:'request-board',action:'sent',actorName:'Partner',label:'New Ask landed'})).not.toContain('Ask');
});
it('translates the practice before adding a count and localizes the nested timing',()=>{
 setActiveLocale('ru');
 const request={categories:['💆 Sensual massage','🤗 Cuddling'],timing:'Tonight',status:'on_deck',createdAt:new Date().toISOString()} as RequestRecord;
 expect(requestTitle(request)).toBe('💆 Чувственный массаж +1');
 expect(approvedRequestBody(request)).toContain('сегодня вечером');
});
it('preserves Cyrillic names instead of treating their first letter as emoji',()=>{
 setActiveLocale('ru');expect(splitActLabel('Объятия')).toEqual({emoji:'',text:'Объятия'});
});
