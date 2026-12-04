import moment from 'moment';
import { logFetch, logResponseBody } from './telemetry';
import url from './url';

const apiUrl = url('/api/');

async function query(method, url, params) {
   const init = {
      method,
      credentials: 'same-origin',
      headers: new Headers(),
   };

   if (method === 'POST' && params) {
      init.headers.append('Content-Type', 'application/json'),
      init.body = JSON.stringify(params);
   } else if (params) {
      if (method === 'GET') {
         url += '?' + getParams(params, true).toString();
      } else {
         init.body = getParams(params, false);
      }
   }

   const { response, log } = await logFetch(apiUrl + url, init)

   if (response.status === 401) {
      throw new UnauthorizedHttpError();
   } else if (!response.ok) {
      let data = null
      try {
         data = await response.json()
         logResponseBody(log, data)
      } catch(e) {
      }
      throw new HttpError(response.status, response.statusText, data);
   } else if (response.status === 204 || response.headers.get('Content-Length') == 0) {
      return;
   }

   const body = await response.json();
   logResponseBody(log, body)

   return postProcess(body);
}

export class HttpError extends Error {
   constructor(status, statusText, data) {
      super(`${status} ${statusText}`)
      Object.setPrototypeOf(this, HttpError.prototype)

      this.status = status
      this.statusText = statusText
      this.data = data
   }
}

function getParams(params, isUrl) {
   const data = true ? new URLSearchParams() : new FormData();
   for (const k in params)
      data.append(k, params[k]);
   return data;
}

const dateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d*)?Z$/;

function postProcess(result) {
   if (!result)
      return result;

   if (typeof result === 'string') {
      if (dateRegex.test(result))
         return moment.parseZone(result).toDate();
   } else if (Array.isArray(result)) {
      return result.map(postProcess);
   } else if (result && typeof result === 'object') {
      for (const prop in result) {
         result[prop] = postProcess(result[prop]);
      }
   }

   return result;
}

function get(url, params) {
   return query('GET', url, params);
}

function post(url, params) {
   return query('POST', url, params);
}

function del(url, params) {
   return query('DELETE', url, params);
}

const enc = encodeURIComponent;

export default {
   getEditathons: () =>
      get('editathons'),

   getEditathon: (code) =>
      get(`editathons/${enc(code)}`),

   getEditathonConfig: (code) =>
      get(`editathons/${enc(code)}/config`),

   setEditathonConfig: (code, editathon) =>
      post(`editathons/${enc(code)}/config`, editathon),

   createEditathon: (editathon) =>
      post(`editathons/new`, editathon),

   addArticle: (code, title, user, captcha) =>
      post(`editathons/${enc(code)}/article`, { title, user, captcha }),

   removeArticles: (code, ids) =>
      post(`editathons/${enc(code)}/removeArticles`, ids),

   setMark: (code, { title, marks, comment }) =>
      post(`editathons/${enc(code)}/mark`, {
         title,
         comment: comment || '',
         marks: JSON.stringify(marks),
      }),

   getResults: (code, limit) =>
      get(`editathons/${enc(code)}/results`, { limit }),

   publishEditathon: (code) =>
      post(`editathons/${enc(code)}/publish`),

   removeEditathon: (code) =>
      del(`editathons/${enc(code)}`),

   getMyCurrentEditathons: () =>
      get('personal/current-editathons'),

   getJuryEditathons: () =>
      get('personal/jury-editathons'),

   getCreatedEditathons: () =>
      get('personal/created-editathons'),

   getDraft: () =>
      get('personal/get-draft'),

   getUnapprovedEditathons: () =>
      get('personal/unapproved-editathons'),

   parse: (wiki, text, title = null) =>
      post('wiki/parse', { wiki, text, title }),

   award: (code, awards) =>
      post(`editathons/${enc(code)}/award`, awards),

   exists: (what, value, existingCode) =>
      get('editathons/exists', { what, value, existingCode }),
};

export function UnauthorizedHttpError() { }
