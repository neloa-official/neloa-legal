'use strict';

window.neloaSite = Object.freeze({
  careersApi: ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    ? 'http://127.0.0.1:5187/demo-neloa-staff-qa/asia-south1/neloaCareersApi'
    : 'https://asia-south1-neloa-0079.cloudfunctions.net/neloaCareersApi',
});
