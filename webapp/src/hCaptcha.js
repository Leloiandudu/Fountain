if (!window.hCaptchaCallback) {
   let resolve
   const promise = new Promise(res => {
      resolve = res
   })

   window.hCaptchaCallback = Object.assign(resolve, {
      promise() {
         return promise
      }
   })

   const script = document.createElement('script')
   script.async = true
   script.defer = true
   script.src = 'https://js.hcaptcha.com/1/api.js?onload=hCaptchaCallback&render=explicit'
   document.head.appendChild(script)
}

export default async function executeHCaptcha(key, hl) {
   const id = 'hcaptcha-' + (Date.now() + Math.random())

   const div = document.createElement('div')
   div.id = id
   document.body.appendChild(div)

   await window.hCaptchaCallback.promise()
   const widget = window.hcaptcha.render(id, {
      sitekey: key,
      size: 'invisible',
      hl,
   })
   const { response } = await window.hcaptcha.execute(widget, { async: true })
   div.remove()
   return response
}
