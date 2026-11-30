import { describe,it,expect } from 'vitest';
import { slugify } from '@/lib/domain/slug';
import { readingMinutes,prepareDoc } from '@/lib/domain/richtext';
import { paragraphsToDoc,parseFrontmatter } from '@/lib/domain/markdown';
import { uploadLimit } from '@/lib/domain/upload';
describe('APORIA domain',()=>{
 it('limits images to 10 MB',()=>expect(uploadLimit('image/png','media')).toBe(10485760));
 it('limits video to 200 MB',()=>expect(uploadLimit('video/mp4','media')).toBe(209715200));
 it('limits PDFs to 50 MB',()=>expect(uploadLimit('application/pdf','pdfs')).toBe(52428800));
 it('keeps Arabic letters and removes diacritics in slugs',()=>expect(slugify('تَأَمُّل جديد')).toBe('تأمل-جديد'));
 it('counts English at 220 words per minute',()=>expect(readingMinutes(paragraphsToDoc([Array(221).fill('word').join(' ')]),'en')).toBe(2));
 it('counts Arabic at 180 words per minute',()=>expect(readingMinutes(paragraphsToDoc([Array(181).fill('كلمة').join(' ')]),'ar')).toBe(2));
 it('gives repeated headings distinct TOC anchors',()=>expect(prepareDoc({type:'doc',content:[{type:'heading',attrs:{level:2},content:[{type:'text',text:'One'}]},{type:'heading',attrs:{level:2},content:[{type:'text',text:'One'}]}]}).toc.map(h=>h.id)).toEqual(['one','one-2']));
 it('keeps colons in frontmatter titles',()=>expect(parseFrontmatter('---\ntitle: Placeholder: a title\n---\nBody').data['title']).toBe('Placeholder: a title'));
});