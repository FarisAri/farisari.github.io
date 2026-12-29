import content from './content';
import { courseHash, courseMap } from './course-map';

const { terms, map } = content.coursework;

// The courses in the picture on the Coursework page, which are the ones with an address of their own.
export const onMap = new Set(map ? courseMap({ ...map, terms }).courses.map((c) => c.code) : []);
export const coursePath = (code) => `/coursework${onMap.has(code) ? courseHash(code) : ''}`;
export const courseName = (code) => terms.flatMap((term) => term.courses).find((course) => course[0] === code)?.[1];
