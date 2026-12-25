(() => {
'use strict';
const E = window.EpixoCore;
const $ = s => document.querySelector(s);
const h = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R = Math.round, clamp = E.clamp;
// Icons are Phosphor (MIT), drawn on a 256 grid.
const ico = (p, c) => `<svg class="${c || 'i'}" viewBox="0 0 256 256">${p}</svg>`;
const I = {
  plus:'<path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z"/>',
  close:'<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>',
  search:'<path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"/>',
  dup:'<path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z"/>',
  trash:'<path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"/>',
  up:'<path d="M205.66,117.66a8,8,0,0,1-11.32,0L136,59.31V216a8,8,0,0,1-16,0V59.31L61.66,117.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0l72,72A8,8,0,0,1,205.66,117.66Z"/>',
  down:'<path d="M205.66,149.66l-72,72a8,8,0,0,1-11.32,0l-72-72a8,8,0,0,1,11.32-11.32L120,196.69V40a8,8,0,0,1,16,0V196.69l58.34-58.35a8,8,0,0,1,11.32,11.32Z"/>',
  lock:'<path d="M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Z"/>',
  unlock:'<path d="M208,80H96V56a32,32,0,0,1,32-32c15.37,0,29.2,11,32.16,25.59a8,8,0,0,0,15.68-3.18C171.32,24.15,151.2,8,128,8A48.05,48.05,0,0,0,80,56V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80Zm0,128H48V96H208V208Z"/>',
  eye:'<path d="M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z"/>',
  eyeoff:'<path d="M53.92,34.62A8,8,0,1,0,42.08,45.38L61.32,66.55C25,88.84,9.38,123.2,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208a127.11,127.11,0,0,0,52.07-10.83l22,24.21a8,8,0,1,0,11.84-10.76Zm47.33,75.84,41.67,45.85a32,32,0,0,1-41.67-45.85ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.16,133.16,0,0,1,25,128c4.69-8.79,19.66-33.39,47.35-49.38l18,19.75a48,48,0,0,0,63.66,70l14.73,16.2A112,112,0,0,1,128,192Zm6-95.43a8,8,0,0,1,3-15.72,48.16,48.16,0,0,1,38.77,42.64,8,8,0,0,1-7.22,8.71,6.39,6.39,0,0,1-.75,0,8,8,0,0,1-8-7.26A32.09,32.09,0,0,0,134,96.57Zm113.28,34.69c-.42.94-10.55,23.37-33.36,43.8a8,8,0,1,1-10.67-11.92A132.77,132.77,0,0,0,231.05,128a133.15,133.15,0,0,0-23.12-30.77C185.67,75.19,158.78,64,128,64a118.37,118.37,0,0,0-19.36,1.57A8,8,0,1,1,106,49.79,134,134,0,0,1,128,48c34.88,0,66.57,13.26,91.66,38.35,18.83,18.83,27.3,37.62,27.65,38.41A8,8,0,0,1,247.31,131.26Z"/>',
  chip:'<path d="M152,96H104a8,8,0,0,0-8,8v48a8,8,0,0,0,8,8h48a8,8,0,0,0,8-8V104A8,8,0,0,0,152,96Zm-8,48H112V112h32Zm88,0H216V112h16a8,8,0,0,0,0-16H216V56a16,16,0,0,0-16-16H160V24a8,8,0,0,0-16,0V40H112V24a8,8,0,0,0-16,0V40H56A16,16,0,0,0,40,56V96H24a8,8,0,0,0,0,16H40v32H24a8,8,0,0,0,0,16H40v40a16,16,0,0,0,16,16H96v16a8,8,0,0,0,16,0V216h32v16a8,8,0,0,0,16,0V216h40a16,16,0,0,0,16-16V160h16a8,8,0,0,0,0-16Zm-32,56H56V56H200v95.87s0,.09,0,.13,0,.09,0,.13V200Z"/>',
  chev:'<path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z"/>',
  spark:'<path d="M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z"/>',
  screen:'<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,160H40V56H216V200ZM80,84A12,12,0,1,1,68,72,12,12,0,0,1,80,84Zm40,0a12,12,0,1,1-12-12A12,12,0,0,1,120,84Z"/>',
  bolt:'<path d="M215.79,118.17a8,8,0,0,0-5-5.66L153.18,90.9l14.66-73.33a8,8,0,0,0-13.69-7l-112,120a8,8,0,0,0,3,13l57.63,21.61L88.16,238.43a8,8,0,0,0,13.69,7l112-120A8,8,0,0,0,215.79,118.17ZM109.37,214l10.47-52.38a8,8,0,0,0-5-9.06L62,132.71l84.62-90.66L136.16,94.43a8,8,0,0,0,5,9.06l52.8,19.8Z"/>',
  usb:'<path d="M252.44,121.34l-48-32A8,8,0,0,0,192,96v24H72V72h33a32,32,0,1,0,0-16H72A16,16,0,0,0,56,72v48H8a8,8,0,0,0,0,16H56v48a16,16,0,0,0,16,16h32v8a16,16,0,0,0,16,16h32a16,16,0,0,0,16-16V176a16,16,0,0,0-16-16H120a16,16,0,0,0-16,16v8H72V136H192v24a8,8,0,0,0,12.44,6.66l48-32a8,8,0,0,0,0-13.32ZM136,48a16,16,0,1,1-16,16A16,16,0,0,1,136,48ZM120,176h32v32H120Zm88-30.95V111l25.58,17Z"/>',
  dl:'<path d="M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z"/>',
  cloud:'<path d="M160,40A88.09,88.09,0,0,0,81.29,88.67,64,64,0,1,0,72,216h88a88,88,0,0,0,0-176Zm0,160H72a48,48,0,0,1,0-96c1.1,0,2.2,0,3.29.11A88,88,0,0,0,72,128a8,8,0,0,0,16,0,72,72,0,1,1,72,72Z"/>',
  check:'<path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/>',
  wand:'<path d="M48,64a8,8,0,0,1,8-8H72V40a8,8,0,0,1,16,0V56h16a8,8,0,0,1,0,16H88V88a8,8,0,0,1-16,0V72H56A8,8,0,0,1,48,64ZM184,192h-8v-8a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0v-8h8a8,8,0,0,0,0-16Zm56-48H224V128a8,8,0,0,0-16,0v16H192a8,8,0,0,0,0,16h16v16a8,8,0,0,0,16,0V160h16a8,8,0,0,0,0-16ZM219.31,80,80,219.31a16,16,0,0,1-22.62,0L36.68,198.63a16,16,0,0,1,0-22.63L176,36.69a16,16,0,0,1,22.63,0l20.68,20.68A16,16,0,0,1,219.31,80Zm-54.63,32L144,91.31l-96,96L68.68,208ZM208,68.69,187.31,48l-32,32L176,100.69Z"/>',
  img:'<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,16V158.75l-26.07-26.06a16,16,0,0,0-22.63,0l-20,20-44-44a16,16,0,0,0-22.62,0L40,149.37V56ZM40,172l52-52,80,80H40Zm176,28H194.63l-36-36,20-20L216,181.38V200ZM144,100a12,12,0,1,1,12,12A12,12,0,0,1,144,100Z"/>',
  chat:'<path d="M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z"/>',
  send:'<path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z"/>',
  play:'<path d="M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z"/>',
  stop:'<path d="M216,56V200a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V56A16,16,0,0,1,56,40H200A16,16,0,0,1,216,56Z"/>',
  more:'<path d="M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128Zm56-12a12,12,0,1,0,12,12A12,12,0,0,0,196,116ZM60,116a12,12,0,1,0,12,12A12,12,0,0,0,60,116Z"/>',
  right:'<path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"/>',
  paste:'<path d="M168,152a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,152Zm-8-40H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Zm56-64V216a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V48A16,16,0,0,1,56,32H92.26a47.92,47.92,0,0,1,71.48,0H200A16,16,0,0,1,216,48ZM96,64h64a32,32,0,0,0-64,0ZM200,48H173.25A47.93,47.93,0,0,1,176,64v8a8,8,0,0,1-8,8H88a8,8,0,0,1-8-8V64a47.93,47.93,0,0,1,2.75-16H56V216H200Z"/>',
  front:'<path d="M205.66,138.34a8,8,0,0,1-11.32,11.32L136,91.31V224a8,8,0,0,1-16,0V91.31L61.66,149.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0ZM216,32H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z"/>',
  back:'<path d="M50.34,117.66a8,8,0,0,1,11.32-11.32L120,164.69V32a8,8,0,0,1,16,0V164.69l58.34-58.35a8,8,0,0,1,11.32,11.32l-72,72a8,8,0,0,1-11.32,0ZM216,208H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z"/>',
  brush:'<path d="M232,32a8,8,0,0,0-8-8c-44.08,0-89.31,49.71-114.43,82.63A60,60,0,0,0,32,164c0,30.88-19.54,44.73-20.47,45.37A8,8,0,0,0,16,224H92a60,60,0,0,0,57.37-77.57C182.3,121.31,232,76.08,232,32ZM92,208H34.63C41.38,198.41,48,183.92,48,164a44,44,0,1,1,44,44Zm32.42-94.45q5.14-6.66,10.09-12.55A76.23,76.23,0,0,1,155,121.49q-5.9,4.94-12.55,10.09A60.54,60.54,0,0,0,124.42,113.55Zm42.7-2.68a92.57,92.57,0,0,0-22-22c31.78-34.53,55.75-45,69.9-47.91C212.17,55.12,201.65,79.09,167.12,110.87Z"/>',
  grid:'<path d="M200,40H56A16,16,0,0,0,40,56V200a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,80H136V56h64ZM120,56v64H56V56ZM56,136h64v64H56Zm144,64H136V136h64v64Z"/>',
  dropper:'<path d="M224,67.3a35.79,35.79,0,0,0-11.26-25.66c-14-13.28-36.72-12.78-50.62,1.13L142.8,62.2a24,24,0,0,0-33.14.77l-9,9a16,16,0,0,0,0,22.64l2,2.06-51,51a39.75,39.75,0,0,0-10.53,38l-8,18.41A13.68,13.68,0,0,0,36,219.3a15.92,15.92,0,0,0,17.71,3.35L71.23,215a39.89,39.89,0,0,0,37.06-10.75l51-51,2.06,2.06a16,16,0,0,0,22.62,0l9-9a24,24,0,0,0,.74-33.18l19.75-19.87A35.75,35.75,0,0,0,224,67.3ZM97,193a24,24,0,0,1-24,6,8,8,0,0,0-5.55.31l-18.1,7.91L57,189.41a8,8,0,0,0,.25-5.75A23.88,23.88,0,0,1,63,159l51-51,33.94,34ZM202.13,82l-25.37,25.52a8,8,0,0,0,0,11.3l4.89,4.89a8,8,0,0,1,0,11.32l-9,9L112,83.26l9-9a8,8,0,0,1,11.31,0l4.89,4.89a8,8,0,0,0,11.33,0l24.94-25.09c7.81-7.82,20.5-8.18,28.29-.81a20,20,0,0,1,.39,28.7Z"/>',
  info:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z"/>',
  ok:'<path d="M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z"/>',
  sealed:'<path d="M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82Zm-11.55,39.29c-4.79,5-9.75,10.17-12.38,16.52-2.52,6.1-2.63,13.07-2.73,19.82-.1,7-.21,14.33-3.32,17.43s-10.39,3.22-17.43,3.32c-6.75.1-13.72.21-19.82,2.73-6.35,2.63-11.52,7.59-16.52,12.38S132,224,128,224s-9.15-4.92-14.11-9.69-10.17-9.75-16.52-12.38c-6.1-2.52-13.07-2.63-19.82-2.73-7-.1-14.33-.21-17.43-3.32s-3.22-10.39-3.32-17.43c-.1-6.75-.21-13.72-2.73-19.82-2.63-6.35-7.59-11.52-12.38-16.52S32,132,32,128s4.92-9.15,9.69-14.11,9.75-10.17,12.38-16.52c2.52-6.1,2.63-13.07,2.73-19.82.1-7,.21-14.33,3.32-17.43S70.51,56.9,77.55,56.8c6.75-.1,13.72-.21,19.82-2.73,6.35-2.63,11.52-7.59,16.52-12.38S124,32,128,32s9.15,4.92,14.11,9.69,10.17,9.75,16.52,12.38c6.1,2.52,13.07,2.63,19.82,2.73,7,.1,14.33.21,17.43,3.32s3.22,10.39,3.32,17.43c.1,6.75.21,13.72,2.73,19.82,2.63,6.35,7.59,11.52,12.38,16.52S224,124,224,128,219.08,137.15,214.31,142.11ZM173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34Z"/>',
  tl:'<path d="M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64Zm8,48H168a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16Zm176,24H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm-48,40H40a8,8,0,0,0,0,16H168a8,8,0,0,0,0-16Z"/>',
  tc:'<path d="M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64ZM64,96a8,8,0,0,0,0,16H192a8,8,0,0,0,0-16Zm152,40H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm-24,40H64a8,8,0,0,0,0,16H192a8,8,0,0,0,0-16Z"/>',
  tr:'<path d="M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64ZM216,96H88a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm0,40H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm0,40H88a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z"/>',
  vt:'<path d="M208,32a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,32ZM176,72V224a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16V72A16,16,0,0,1,96,56h64A16,16,0,0,1,176,72Zm-16,0H96V224h64Z"/>',
  vm:'<path d="M208,120H176V48a16,16,0,0,0-16-16H96A16,16,0,0,0,80,48v72H48a8,8,0,0,0,0,16H80v72a16,16,0,0,0,16,16h64a16,16,0,0,0,16-16V136h32a8,8,0,0,0,0-16Zm-48,88H96V48h64Z"/>',
  vb:'<path d="M208,232a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,232ZM80,192V40A16,16,0,0,1,96,24h64a16,16,0,0,1,16,16V192a16,16,0,0,1-16,16H96A16,16,0,0,1,80,192Zm16,0h64V40H96Z"/>',
  spreadx:'<path d="M112,48V208a8,8,0,0,1-16,0V136H43.31l18.35,18.34a8,8,0,0,1-11.32,11.32l-32-32a8,8,0,0,1,0-11.32l32-32a8,8,0,0,1,11.32,11.32L43.31,120H96V48a8,8,0,0,1,16,0Zm125.66,74.34-32-32a8,8,0,0,0-11.32,11.32L212.69,120H160V48a8,8,0,0,0-16,0V208a8,8,0,0,0,16,0V136h52.69l-18.35,18.34a8,8,0,0,0,11.32,11.32l32-32A8,8,0,0,0,237.66,122.34Z"/>',
  spready:'<path d="M216,152a8,8,0,0,1-8,8H136v52.69l18.34-18.35a8,8,0,0,1,11.32,11.32l-32,32a8,8,0,0,1-11.32,0l-32-32a8,8,0,0,1,11.32-11.32L120,212.69V160H48a8,8,0,0,1,0-16H208A8,8,0,0,1,216,152ZM48,112H208a8,8,0,0,0,0-16H136V43.31l18.34,18.35a8,8,0,0,0,11.32-11.32l-32-32a8,8,0,0,0-11.32,0l-32,32a8,8,0,0,0,11.32,11.32L120,43.31V96H48a8,8,0,0,0,0,16Z"/>',
  all:'<path d="M104,40a8,8,0,0,1,8-8h32a8,8,0,0,1,0,16H112A8,8,0,0,1,104,40Zm40,168H112a8,8,0,0,0,0,16h32a8,8,0,0,0,0-16ZM208,32H184a8,8,0,0,0,0,16h24V72a8,8,0,0,0,16,0V48A16,16,0,0,0,208,32Zm8,72a8,8,0,0,0-8,8v32a8,8,0,0,0,16,0V112A8,8,0,0,0,216,104Zm0,72a8,8,0,0,0-8,8v24H184a8,8,0,0,0,0,16h24a16,16,0,0,0,16-16V184A8,8,0,0,0,216,176ZM40,152a8,8,0,0,0,8-8V112a8,8,0,0,0-16,0v32A8,8,0,0,0,40,152Zm32,56H48V184a8,8,0,0,0-16,0v24a16,16,0,0,0,16,16H72a8,8,0,0,0,0-16ZM40,80a8,8,0,0,0,8-8V48H72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,48V72A8,8,0,0,0,40,80ZM176,184H80a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8h96a8,8,0,0,1,8,8v96A8,8,0,0,1,176,184Zm-8-96H88v80h80Z"/>',
  folder:'<path d="M216,72H131.31L104,44.69A15.86,15.86,0,0,0,92.69,40H40A16,16,0,0,0,24,56V200.62A15.4,15.4,0,0,0,39.38,216H216.89A15.13,15.13,0,0,0,232,200.89V88A16,16,0,0,0,216,72ZM40,56H92.69l16,16H40ZM216,200H40V88H216Z"/>',
  filec:'<path d="M48,180c0,11,7.18,20,16,20a14.24,14.24,0,0,0,10.22-4.66A8,8,0,0,1,85.78,206.4,30.06,30.06,0,0,1,64,216c-17.65,0-32-16.15-32-36s14.35-36,32-36a30.06,30.06,0,0,1,21.78,9.6,8,8,0,0,1-11.56,11.06A14.24,14.24,0,0,0,64,160C55.18,160,48,169,48,180ZM216,88V216a16,16,0,0,1-16,16H120a8,8,0,0,1,0-16h80V96H152a8,8,0,0,1-8-8V40H56v72a8,8,0,0,1-16,0V40A16,16,0,0,1,56,24h96a8,8,0,0,1,5.66,2.34l56,56A8,8,0,0,1,216,88Zm-56-8h28.69L160,51.31Z"/>',
  pkg:'<path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z"/>',
  code:'<path d="M69.12,94.15,28.5,128l40.62,33.85a8,8,0,1,1-10.24,12.29l-48-40a8,8,0,0,1,0-12.29l48-40a8,8,0,0,1,10.24,12.3Zm176,27.7-48-40a8,8,0,1,0-10.24,12.3L227.5,128l-40.62,33.85a8,8,0,1,0,10.24,12.29l48-40a8,8,0,0,0,0-12.29ZM162.73,32.48a8,8,0,0,0-10.25,4.79l-64,176a8,8,0,0,0,4.79,10.26A8.14,8.14,0,0,0,96,224a8,8,0,0,0,7.52-5.27l64-176A8,8,0,0,0,162.73,32.48Z"/>',
  house:'<path d="M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z"/>',
  pencil:'<path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"/>',
  camera:'<path d="M208,56H180.28L166.65,35.56A8,8,0,0,0,160,32H96a8,8,0,0,0-6.65,3.56L75.71,56H48A24,24,0,0,0,24,80V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V80A24,24,0,0,0,208,56Zm8,136a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8H80a8,8,0,0,0,6.66-3.56L100.28,48h55.43l13.63,20.44A8,8,0,0,0,176,72h32a8,8,0,0,1,8,8ZM128,88a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,88Zm0,72a28,28,0,1,1,28-28A28,28,0,0,1,128,160Z"/>',
  image:'<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,16V158.75l-26.07-26.06a16,16,0,0,0-22.63,0l-20,20-44-44a16,16,0,0,0-22.62,0L40,149.37V56ZM40,172l52-52,80,80H40Zm176,28H194.63l-36-36,20-20L216,181.38V200ZM144,100a12,12,0,1,1,12,12A12,12,0,0,1,144,100Z"/>',
  palette:'<path d="M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Zm13,93.71A15.89,15.89,0,0,1,198.21,160H152a32,32,0,0,0-32,32,16,16,0,0,1-21.31,15.07C62.49,194.3,40,164,40,128a88,88,0,0,1,87.09-88h.9a88.35,88.35,0,0,1,88,87.25A88.86,88.86,0,0,1,213.81,147.6ZM140,76a12,12,0,1,1-12-12A12,12,0,0,1,140,76ZM96,100A12,12,0,1,1,84,88,12,12,0,0,1,96,100Zm0,56a12,12,0,1,1-12-12A12,12,0,0,1,96,156Zm88-56a12,12,0,1,1-12-12A12,12,0,0,1,184,100Z"/>',
  cornersOut:'<path d="M216,48V88a8,8,0,0,1-16,0V56H168a8,8,0,0,1,0-16h40A8,8,0,0,1,216,48ZM88,200H56V168a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H88a8,8,0,0,0,0-16Zm120-40a8,8,0,0,0-8,8v32H168a8,8,0,0,0,0,16h40a8,8,0,0,0,8-8V168A8,8,0,0,0,208,160ZM88,40H48a8,8,0,0,0-8,8V88a8,8,0,0,0,16,0V56H88a8,8,0,0,0,0-16Z"/>',
  rotate:'<path d="M205.66,221.66l-24,24a8,8,0,0,1-11.32-11.32L180.69,224H80a24,24,0,0,1-24-24V104a8,8,0,0,1,16,0v96a8,8,0,0,0,8,8H180.69l-10.35-10.34a8,8,0,0,1,11.32-11.32l24,24A8,8,0,0,1,205.66,221.66ZM80,72a8,8,0,0,0,5.66-13.66L75.31,48H176a8,8,0,0,1,8,8v96a8,8,0,0,0,16,0V56a24,24,0,0,0-24-24H75.31L85.66,21.66A8,8,0,1,0,74.34,10.34l-24,24a8,8,0,0,0,0,11.32l24,24A8,8,0,0,0,80,72Z"/>',
  py:'<path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40v72a8,8,0,0,0,16,0V40h88V88a8,8,0,0,0,8,8h48V216H168a8,8,0,0,0,0,16h32a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM64,144H48a8,8,0,0,0-8,8v56a8,8,0,0,0,16,0v-8h8a28,28,0,0,0,0-56Zm0,40H56V160h8a12,12,0,0,1,0,24Zm90.78-27.76-18.78,30V208a8,8,0,0,1-16,0V186.29l-18.78-30a8,8,0,1,1,13.56-8.48L128,168.91l13.22-21.15a8,8,0,1,1,13.56,8.48Z"/>',
  xml:'<path d="M181.66,146.34a8,8,0,0,1,0,11.32l-24,24a8,8,0,0,1-11.32-11.32L164.69,152l-18.35-18.34a8,8,0,0,1,11.32-11.32Zm-72-24a8,8,0,0,0-11.32,0l-24,24a8,8,0,0,0,0,11.32l24,24a8,8,0,0,0,11.32-11.32L91.31,152l18.35-18.34A8,8,0,0,0,109.66,122.34ZM216,88V216a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V40A16,16,0,0,1,56,24h96a8,8,0,0,1,5.66,2.34l56,56A8,8,0,0,1,216,88Zm-56-8h28.69L160,51.31Zm40,136V96H152a8,8,0,0,1-8-8V40H56V216H200Z"/>',
  file:'<path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Z"/>',
  layers:'<path d="M230.91,172A8,8,0,0,1,228,182.91l-96,56a8,8,0,0,1-8.06,0l-96-56A8,8,0,0,1,36,169.09l92,53.65,92-53.65A8,8,0,0,1,230.91,172ZM220,121.09l-92,53.65L36,121.09A8,8,0,0,0,28,134.91l96,56a8,8,0,0,0,8.06,0l96-56A8,8,0,1,0,220,121.09ZM24,80a8,8,0,0,1,4-6.91l96-56a8,8,0,0,1,8.06,0l96,56a8,8,0,0,1,0,13.82l-96,56a8,8,0,0,1-8.06,0l-96-56A8,8,0,0,1,24,80Zm23.88,0L128,126.74,208.12,80,128,33.26Z"/>',
  screens:'<path d="M184,72H40A16,16,0,0,0,24,88V200a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V88A16,16,0,0,0,184,72Zm0,128H40V88H184V200ZM232,56V176a8,8,0,0,1-16,0V56H64a8,8,0,0,1,0-16H216A16,16,0,0,1,232,56Z"/>',
  tpl:'<path d="M104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48Z"/>',
  doctor:'<path d="M220,160a12,12,0,1,1-12-12A12,12,0,0,1,220,160Zm-4.55,39.29A48.08,48.08,0,0,1,168,240H144a48.05,48.05,0,0,1-48-48V151.49A64,64,0,0,1,40,88V40a8,8,0,0,1,8-8H72a8,8,0,0,1,0,16H56V88a48,48,0,0,0,48.64,48c26.11-.34,47.36-22.25,47.36-48.83V48H136a8,8,0,0,1,0-16h24a8,8,0,0,1,8,8V87.17c0,32.84-24.53,60.29-56,64.31V192a32,32,0,0,0,32,32h24a32.06,32.06,0,0,0,31.22-25,40,40,0,1,1,16.23.27ZM232,160a24,24,0,1,0-24,24A24,24,0,0,0,232,160Z"/>',
  keys:'<path d="M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,144H32V64H224V192Zm-16-64a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,128Zm0-32a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,96ZM72,160a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16h8A8,8,0,0,1,72,160Zm96,0a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,160Zm40,0a8,8,0,0,1-8,8h-8a8,8,0,0,1,0-16h8A8,8,0,0,1,208,160Z"/>',
  add:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48-88a8,8,0,0,1-8,8H136v32a8,8,0,0,1-16,0V136H88a8,8,0,0,1,0-16h32V88a8,8,0,0,1,16,0v32h32A8,8,0,0,1,176,128Z"/>',
  undo:'<path d="M232,144a64.07,64.07,0,0,1-64,64H80a8,8,0,0,1,0-16h88a48,48,0,0,0,0-96H51.31l34.35,34.34a8,8,0,0,1-11.32,11.32l-48-48a8,8,0,0,1,0-11.32l48-48A8,8,0,0,1,85.66,45.66L51.31,80H168A64.07,64.07,0,0,1,232,144Z"/>',
  redo:'<path d="M170.34,130.34,204.69,96H88a48,48,0,0,0,0,96h88a8,8,0,0,1,0,16H88A64,64,0,0,1,88,80H204.69L170.34,45.66a8,8,0,0,1,11.32-11.32l48,48a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32-11.32Z"/>',
  left:'<path d="M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z"/>',
  sidebar:'<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H80V200H40ZM216,200H96V56H216V200Z"/>',
  copy:'<path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z"/>',
  al:'<path d="M48,40V216a8,8,0,0,1-16,0V40a8,8,0,0,1,16,0Zm16,64V64A16,16,0,0,1,80,48h96a16,16,0,0,1,16,16v40a16,16,0,0,1-16,16H80A16,16,0,0,1,64,104Zm16,0h96V64H80Zm152,48v40a16,16,0,0,1-16,16H80a16,16,0,0,1-16-16V152a16,16,0,0,1,16-16H216A16,16,0,0,1,232,152Zm-16,40V152H80v40H216Z"/>',
  ac:'<path d="M208,136H136V120h48a16,16,0,0,0,16-16V64a16,16,0,0,0-16-16H136V32a8,8,0,0,0-16,0V48H72A16,16,0,0,0,56,64v40a16,16,0,0,0,16,16h48v16H48a16,16,0,0,0-16,16v40a16,16,0,0,0,16,16h72v16a8,8,0,0,0,16,0V208h72a16,16,0,0,0,16-16V152A16,16,0,0,0,208,136ZM72,64H184v40H72ZM208,192H48V152H208v40Z"/>',
  ar:'<path d="M224,40V216a8,8,0,0,1-16,0V40a8,8,0,0,1,16,0ZM192,64v40a16,16,0,0,1-16,16H80a16,16,0,0,1-16-16V64A16,16,0,0,1,80,48h96A16,16,0,0,1,192,64Zm-16,0H80v40h96Zm16,88v40a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V152a16,16,0,0,1,16-16H176A16,16,0,0,1,192,152Zm-16,0H40v40H176Z"/>',
  at:'<path d="M224,40a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,40ZM208,80v96a16,16,0,0,1-16,16H152a16,16,0,0,1-16-16V80a16,16,0,0,1,16-16h40A16,16,0,0,1,208,80Zm-16,0H152v96h40Zm-72,0V216a16,16,0,0,1-16,16H64a16,16,0,0,1-16-16V80A16,16,0,0,1,64,64h40A16,16,0,0,1,120,80Zm-16,0H64V216h40Z"/>',
  am:'<path d="M224,120H208V72a16,16,0,0,0-16-16H152a16,16,0,0,0-16,16v48H120V48a16,16,0,0,0-16-16H64A16,16,0,0,0,48,48v72H32a8,8,0,0,0,0,16H48v72a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V136h16v48a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V136h16a8,8,0,0,0,0-16ZM104,208H64V48h40Zm88-24H152V72h40Z"/>',
  ab:'<path d="M224,216a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,216Zm-88-40V80a16,16,0,0,1,16-16h40a16,16,0,0,1,16,16v96a16,16,0,0,1-16,16H152A16,16,0,0,1,136,176Zm16,0h40V80H152ZM48,176V40A16,16,0,0,1,64,24h40a16,16,0,0,1,16,16V176a16,16,0,0,1-16,16H64A16,16,0,0,1,48,176Zm16,0h40V40H64Z"/>',
  auto:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm8,16.37a86.4,86.4,0,0,1,16,3V212.67a86.4,86.4,0,0,1-16,3Zm32,9.26a87.81,87.81,0,0,1,16,10.54V195.83a87.81,87.81,0,0,1-16,10.54ZM40,128a88.11,88.11,0,0,1,80-87.63V215.63A88.11,88.11,0,0,1,40,128Zm160,50.54V77.46a87.82,87.82,0,0,1,0,101.08Z"/>',
  light:'<path d="M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm72,88a64,64,0,1,1-64-64A64.07,64.07,0,0,1,192,128Zm-16,0a48,48,0,1,0-48,48A48.05,48.05,0,0,0,176,128ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z"/>',
  dark:'<path d="M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z"/>'
};

// Choosing a widget with S.sel = id always clears the rest of a multiple selection, which lives in S.more.
const S = {p: null, picked: null, more: [], get sel() { return this.picked; }, set sel(id) { this.picked = id; this.more = []; }, hover: null, zoom: 1, mode: 'design', hist: [], fut: [], clip: null, look: null, grid: false, code: false, ctab: 'c', lv: 9, left: 'widgets', q: '', icons: false, still: false, iq: '', istyle: 'line', swap: null, mob: null, lastFit: true};
const LKEY = 'epixo.project.v2';
const cur = () => S.p.screens.find(s => s.id == S.p.cur) || S.p.screens[0];
const selW = () => S.sel ? cur().widgets.find(w => w.id == S.sel) : null;
const selIds = () => S.sel ? [S.sel, ...S.more] : [];
const selWs = () => { const ids = selIds(); return cur().widgets.filter(w => ids.includes(w.id)); };
const BW = () => S.p.board.w, BH = () => S.p.board.h;
const isMob = () => innerWidth <= 900;
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const keys = s => MAC ? s : s.replace(/⇧⌘/g, 'Ctrl Shift ').replace(/⌥⌘/g, 'Ctrl Alt ').replace(/⌘/g, 'Ctrl ').replace(/⇧/g, 'Shift ').replace(/⌥/g, 'Alt ').replace(/⌫/g, 'Del');

/* ---------------- capabilities ---------------- */
const use = n => (window.epixoHost && window.epixoHost.use) ? window.epixoHost.use(n).catch(() => null) : Promise.resolve(null);
// Saved parts for makers who are not signed in, kept in this browser.
const partsHere = () => { try { return JSON.parse(localStorage.getItem('epixo.library') || '[]'); } catch (e) { return []; } };
const LIBRARY = {
  list: async () => partsHere().map(p => ({id: p.id, name: p.name, w: p.w, h: p.h, can_delete: 1})), teams: async () => [],
  get: async id => JSON.parse(partsHere().find(p => p.id == id).json),
  add: async ({name, part, w, h}) => localStorage.setItem('epixo.library', JSON.stringify([{id: newPid(), name, w, h, json: part}, ...partsHere()])),
  remove: async id => localStorage.setItem('epixo.library', JSON.stringify(partsHere().filter(p => p.id != id)))
};
const CAP = {sample: null, downloads: null, db: null, user: null, uid: null, library: LIBRARY, versions: null};
const capsReady = Promise.all([use('sample'), use('downloads'), use('db'), use('user'), use('library'), use('versions')]).then(async ([sa, dl, db, us, li, ve]) => {
  CAP.sample = sa; CAP.downloads = dl; CAP.db = db; CAP.user = us; CAP.library = li || LIBRARY; CAP.versions = ve;
  if (us && db) { try { CAP.uid = await us.id(); } catch (e) { CAP.uid = null; } }
  renderSaveState();
  if (S.left == 'device') renderLeft();
  cloudSave();
});

/* ---------------- persistence ---------------- */
function newPid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function migrate(p) {
  p = E.cleanProject(p);
  if (!p) return null;
  p.pid = p.pid || newPid();
  p.screens.forEach(s => s.widgets.forEach(w => {
    if (w.type == 'label' && !w.valign) w.valign = 'center';
    if (!E.faceOf(w)) delete w.face;
  }));
  return p;
}
function load() {
  try { const raw = localStorage.getItem(LKEY) || localStorage.getItem('epixo.project.v1'); if (raw) { const p = migrate(JSON.parse(raw)); if (p) return p; } } catch (e) {}
  const p = E.defaultProject(); p.pid = newPid(); return p;
}
// Where the open project stands in the maker's account: the version last seen there, whether changes still have to be
// saved, and whether it may only be viewed. Kept in the browser, so a reload never saves over a newer version.
const SKEY = 'epixo.sync';
let sync = {pid: null, rev: null, dirty: false, view: false};
function setSync(o) { sync = Object.assign({pid: S.p.pid, rev: null, dirty: true, view: false}, o); try { localStorage.setItem(SKEY, JSON.stringify(sync)); } catch (e) {} renderSaveState(); }
function loadSync() { sync.pid = S.p.pid; try { const o = JSON.parse(localStorage.getItem(SKEY)); if (o && o.pid == S.p.pid) sync = o; } catch (e) {} }
let saveT, cloudT, cloudBusy = false, cloudOk = null, cloudQ = Promise.resolve(), clash = null;
const keepLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify(S.p)); } catch (e) {} };
function save() {
  if (sync.view) ownCopy('You can view this project. Your changes go in your own copy.');
  S.p.updated = Date.now();
  clearTimeout(saveT); saveT = setTimeout(keepLocal, 200);
  if (!sync.dirty) setSync({...sync, dirty: true});
  clearTimeout(cloudT); cloudT = setTimeout(cloudSave, 1500);
  renderSaveState();
  watchers.forEach(fn => fn(S.p));
}
const watchers = [];
function projectRef(pid) { return CAP.db.collection('data/users/' + CAP.uid).doc(pid); }
// One save at a time, in order. Waiting for it means everything up to now has been tried.
const cloudSave = () => cloudQ = cloudQ.then(saveNow);
async function saveNow() {
  if (!CAP.db || !CAP.uid || !sync.dirty || clash) return;
  const P = S.p, pid = P.pid, at = P.updated, json = JSON.stringify(P), last = sync.key, key = newPid();
  cloudBusy = true; renderSaveState();
  try {
    if (json.length > E.PROJECT_LIMIT) throw {code: 'too_big'};
    setSync({...sync, key});
    const rev = await projectRef(pid).set({kind: 'epixo-project', name: P.name, board: P.board.brand + ' ' + P.board.name, w: P.board.w, h: P.board.h, screens: P.screens.length, updated: at || Date.now(), json}, {rev: sync.rev, key, last, keep: sync.keep});
    cloudOk = true;
    if (S.p.pid == pid) setSync({rev, dirty: S.p.updated != at});
  } catch (e) {
    const code = e && e.code; cloudOk = code == 'too_big' ? 'big' : false;
    if (S.p.pid == pid) {
      if (code == 'denied') ownCopy('This project is not shared with you for changes, so your work is in your own copy.');
      else if (code == 'conflict') openClash();
      else if (code != 'too_big') { clearTimeout(cloudT); cloudT = setTimeout(cloudSave, 15000); }
    }
  }
  cloudBusy = false; renderSaveState();
}
addEventListener('online', () => cloudSave());
// The same work under a new project, which nobody else has.
function ownCopy(msg) {
  S.p.pid = newPid(); S.p.name = (S.p.name + ' copy').slice(0, 80); setSync({}); keepLocal();
  renderHeader(); toast(msg);
  clearTimeout(cloudT); cloudT = setTimeout(cloudSave, 300);
}
// Someone saved this project while it was being changed here. Nothing is thrown away, whichever version goes on.
function openClash() {
  clash = S.p.pid; let picked = false;
  const m = modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>There is a newer version</h2><p>This project was saved somewhere else while you were working on it.</p></div></div>
    <div class="sheet-f"><span class="status" role="status"></span><button class="btn2" data-v="newer">Open the newer one</button><button class="primary" data-v="mine">Keep mine as a copy</button></div></div>`, () => { if (!picked) { clash = null; ownCopy('Your version is now its own project.'); } });
  m.el.querySelector('[data-v=mine]').onclick = () => m.close();
  m.el.querySelector('[data-v=newer]').onclick = async () => {
    try { const d = await projectRef(clash).get(), p = JSON.parse(d.data().json); p.pid = clash; picked = true; clash = null; m.close(); applyRemote(p, {rev: d.rev, text: 'Opened the newer version. Undo brings yours back.'}); }
    catch (e) { m.el.querySelector('.status').textContent = 'It could not be opened right now.'; }
  };
}
// Replaces the open project with another one.
function switchTo(p, o) {
  o = o || {}; const b = S.p.board;
  S.hist = []; S.fut = []; S.p = p; S.sel = null; S.lv = p.lvgl || 9; fixSel(); boardChanged(b); setSync(o);
  if (ENG) { ENG.synced.clear(); syncAll(); } TH = null; DOC = E.doctor(S.p, measure);
  if (o.rev) keepLocal(); else save();
  renderAll(); requestAnimationFrame(() => fit());
}
async function openSaved(pid) {
  await capsReady;
  const d = await projectRef(pid).get(), p = migrate(JSON.parse(d.data().json)); if (!p) throw new Error('unreadable');
  p.pid = pid; await cloudSave(); switchTo(p, {rev: d.rev || null, dirty: !d.rev, view: d.canEdit === false}); return p;
}
// A change saved somewhere else: by a teammate, an AI, or this maker on another device. It lands as one undo step and
// keeps what the maker had open.
function applyRemote(p, o) {
  p = migrate(p); if (!p) return false;
  const b = S.p.board, keepScreen = S.p.cur, keepSel = S.sel, sameProject = p.pid == S.p.pid, view = sameProject && sync.view;
  if (!sameProject) { S.hist = []; S.fut = []; }
  else if (o.by && S.remote && S.remote.by == o.by && S.remote.at == S.hist.length) S.fut = [];
  else { push(); S.remote = {by: o.by, at: S.hist.length}; }
  S.p = p;
  if (sameProject && !o.switchScreen && p.screens.some(s => s.id == keepScreen)) S.p.cur = keepScreen;
  S.sel = keepSel; fixSel(); boardChanged(b); setSync({rev: o.rev || null, dirty: !o.rev, view});
  if (ENG) { ENG.synced.clear(); syncAll(); } TH = null;
  keepLocal(); renderAll(); if (!sameProject) requestAnimationFrame(() => fit());
  if (o.text) toast(o.text);
  return true;
}
function renderSaveState() {
  const el = $('#saveState'), cloud = CAP.db && CAP.uid && CAP.uid != 'local', saved = cloud && sync.rev && !sync.dirty, busy = cloud && !sync.view && (cloudBusy || (sync.dirty && cloudOk !== false && cloudOk !== 'big'));
  const text = !cloud ? 'Saved in this browser' : sync.view ? 'You can view this project. Changes go in your own copy' : busy ? 'Saving' : saved ? 'Saved to your account' : cloudOk === 'big' ? 'Too big for your account, saved in this browser' : cloudOk === false ? 'Your account could not be reached. Saved in this browser, and tried again soon' : 'Saved in this browser';
  el.className = 'save' + (busy ? ' busy' : saved ? ' cloud' : '');
  el.title = text; el.querySelector('span').textContent = 'Projects. ' + text;
}

/* ---------------- history ---------------- */
const snap = () => JSON.stringify(S.p);
function push(before) { S.hist.push(before || snap()); if (S.hist.length > 150) S.hist.shift(); S.fut = []; }
function fixSel() { if (!S.p.screens.some(s => s.id == S.p.cur)) S.p.cur = S.p.screens[0].id; const ids = selWs().map(w => w.id); S.sel = ids[0] || null; S.more = ids.slice(1); }
function step(from, to) {
  const now = snap(); while (from.length && from[from.length - 1] == now) from.pop();
  if (!from.length) { renderHeader(); return; }
  to.push(now); const b = S.p.board, {pid, name} = S.p; S.p = JSON.parse(from.pop()); if (S.p.pid != pid) Object.assign(S.p, {pid, name}); fixSel(); boardChanged(b); save(); renderAll();
}
const undo = () => step(S.hist, S.fut), redo = () => step(S.fut, S.hist);
function mutate(fn) { const b = S.p.board, hold = E.holdPages(cur()); push(); fn(); if (S.p.board == b) hold(); boardChanged(b); save(); renderAll(); }
function boardChanged(prev) { const b = S.p.board; if (ENG && (prev.w != b.w || prev.h != b.h)) drawn(); }

/* ---------------- engine ---------------- */
const ENGINE = 'epixo-lvgl.wasm';
let ENG = null, TH = null, engineState = 'loading', engineErr = '';
const canvas = $('#lvcanvas'), raw = document.createElement('canvas'), ctx = raw.getContext('2d');
// The engine draws the screen as large as it is on the page, so text is sharp at any zoom. The design keeps the
// display's own pixels, and "Show real pixels" draws exactly those, each as a clean square.
let sharp = 1, grid = 1, dots = false, tuneT = 0;
try { dots = !!localStorage.getItem('epixo.pixels'); } catch (e) {}
function drawn() {
  const q = dots ? S.p : E.enlarge(S.p, sharp), b = q.board;
  if (ENG && (ENG.w != b.w || ENG.h != b.h)) { ENG.init(b.w, b.h); sizeCanvas(); }
  return q;
}
function show() { const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(raw, 0, 0, canvas.width, canvas.height); }
function sizeCanvas() { raw.width = ENG ? ENG.w : BW(); raw.height = ENG ? ENG.h : BH(); canvas.width = raw.width * grid; canvas.height = raw.height * grid; if (ENG) ENG.img = null; }
// Follows the zoom once it settles. A screen someone is trying out is left alone, because drawing it again resets it.
function tune() {
  const b = S.p.board, want = S.zoom * devicePixelRatio, g = dots ? clamp(Math.ceil(want - .05), 1, Math.max(1, Math.floor(4096 / Math.max(b.w, b.h)))) : 1;
  if (g != grid) { grid = g; canvas.width = raw.width * g; canvas.height = raw.height * g; show(); }
  clearTimeout(tuneT);
  if (!ENG || dots || S.mode == 'preview') return;
  tuneT = setTimeout(async () => {
    const to = Math.min(want, Math.sqrt(4e6 / b.w / b.h)), next = E.enlarge(S.p, to), id = tuneT;
    if (next.board.w != ENG.w) { await ENG.ready(E.toScript(next)); if (id != tuneT || S.mode == 'preview') return; }
    sharp = to; syncAll();
  }, ENG.tuned ? 140 : 0);
  ENG.tuned = true;
}
function toggleDots() {
  dots = !dots; try { localStorage.setItem('epixo.pixels', dots ? '1' : ''); } catch (e) {}
  if (ENG) { drawn(); ENG.synced.clear(); syncAll(); } tune();
}
async function startEngine() {
  try {
    ENG = await EpixoEngine.create(ENGINE, BW(), BH());
    ENG.onfonts = () => { ENG.synced.clear(); syncAll(); refreshDoc(); };
    sizeCanvas(); engineState = 'on';
    canvas.hidden = false; $('#screen').classList.add('engine');
    syncAll(); tune(); renderEngChip(); renderLeft(); renderInspector();
    requestAnimationFrame(frame);
  } catch (e) {
    engineState = 'off'; engineErr = String(e && e.message || e);
    renderEngChip(); renderCanvas();
  }
}
async function thumbEngine() {
  if (TH) return TH;
  if (engineState != 'on') return null;
  TH = await EpixoEngine.create(ENGINE, BW(), BH()).catch(() => null);
  return TH;
}
function renderEngChip() {
  const c = $('#engChip'), on = engineState == 'on', off = engineState == 'off';
  c.className = 'engchip' + (on ? ' on' : off ? ' off' : '');
  c.querySelector('span').textContent = on ? 'LVGL 9.2' : off ? 'Quick preview' : 'Loading';
  c.title = on ? 'Drawn by real LVGL, the same library your display runs' : off ? 'LVGL could not start here, so this is an approximate preview. ' + engineErr : '';
}
function syncScreen(q, id) {
  const sc = E.scriptScreen(q, q.screens.find(s => s.id == id));
  if (ENG.synced.get(id) === sc) return;
  ENG.exec(sc); ENG.synced.set(id, sc);
  // Measuring needs the fonts in the sizes of the design too.
  if (q != S.p) { const plain = E.scriptScreen(S.p, S.p.screens.find(s => s.id == id)), keys = EpixoEngine.fontsIn(plain); if (ENG.useFonts(keys).length) ENG.ready(plain).then(() => { ENG.useFonts(keys); refreshDoc(); }); }
}
function syncAll() {
  if (!ENG) return;
  const ids = new Set(S.p.screens.map(s => s.id));
  for (const id of [...ENG.synced.keys()]) if (!ids.has(id)) { ENG.exec('K\t' + E.sid(id)); ENG.synced.delete(id); }
  const q = drawn(); S.p.screens.forEach(s => syncScreen(q, s.id));
  ENG.exec('L\t' + E.sid(cur().id));
}
function syncCurrent() {
  if (!ENG) return;
  const ids = new Set(S.p.screens.map(s => s.id));
  for (const id of [...ENG.synced.keys()]) if (!ids.has(id)) { ENG.exec('K\t' + E.sid(id)); ENG.synced.delete(id); }
  syncScreen(drawn(), cur().id);
  ENG.exec('L\t' + E.sid(cur().id));
  mirrorPush();
}
// When a screen opens in preview, its readings rise to their value. A touch finishes the rise at once.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let last = 0, rafQ = false, riseAt = 0;
function frame(t) {
  const dt = last ? Math.min(100, t - last) : 16; last = t;
  if (ENG && !document.hidden) {
    if (riseAt) { const k = riseAt < 0 ? 1 : (t - riseAt) / 1100; ENG.exec(E.riseScript(cur(), Math.min(1, Math.max(0, k)))); if (k >= 1) riseAt = 0; }
    if (ENG.tick(dt)) { ENG.paint(ctx); show(); }
    if (S.mode == 'preview') {
      const a = ENG.active();
      if (a >= 0 && E.sid(cur().id) != a) { const s = S.p.screens.find(x => E.sid(x.id) == a); if (s) { S.p.cur = s.id; riseAt = calm.matches ? 0 : t; renderTabs(); if (S.left == 'screens' || S.left == 'layers') renderLeft(); } }
    }
  }
  requestAnimationFrame(frame);
}
function measure(font, text, face) { return (ENG && ENG.measure(font, text, face)) ?? E.measureText(font, text, face); }

/* ---------------- HTML fallback / hit layer ---------------- */
function arcD(cx, cy, r, a0, a1) { const p = a => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${(a1 - a0) > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; }
const frac = w => clamp(((+w.value) - (+w.min)) / (((+w.max) - (+w.min)) || 1), 0, 1);
function wEl(w) {
  const el = document.createElement('div'); el.className = 'w w-' + w.type; el.dataset.id = w.id;
  const st = el.style; st.left = w.x + 'px'; st.top = w.y + 'px'; st.width = w.w + 'px'; st.height = w.h + 'px'; st.opacity = (w.opacity == null ? 100 : w.opacity) / 100; if (!E.showing(cur(), w)) el.hidden = true;
  if (engineState == 'on') return el;
  const t = w.type;
  if (t == 'label') { st.color = w.fg; st.fontSize = w.font + 'px'; st.paddingTop = E.padOf(w) + 'px'; st.justifyContent = {left: 'flex-start', center: 'center', right: 'flex-end'}[w.align] || 'flex-start'; st.textAlign = w.align; if (w.bg && w.bg != 'transparent') { st.background = w.bg; st.borderRadius = (w.radius || 0) + 'px'; st.paddingLeft = st.paddingRight = '8px'; } el.textContent = w.text; }
  else if (t == 'button') { st.background = w.bg; st.color = w.fg; st.borderRadius = w.radius + 'px'; st.fontSize = w.font + 'px'; el.textContent = w.text; }
  else if (t == 'panel') { st.background = w.bg; st.borderRadius = w.radius + 'px'; if (w.border) st.border = w.border + 'px solid ' + w.borderColor; if (w.shadow) st.boxShadow = '0 6px 24px rgba(16,24,40,.08)'; }
  else if (t == 'switch') { const k = w.h - 6; el.innerHTML = `<div class="sw-track" style="border-radius:${w.h / 2}px;background:${w.checked ? w.accent : w.bg}"></div><div class="sw-knob" style="width:${k}px;height:${k}px;left:${w.checked ? w.w - k - 3 : 3}px"></div>`; }
  else if (t == 'slider') { const f = frac(w) * 100, k = Math.max(w.h * 2.2, 18); el.innerHTML = `<div class="sl-track" style="right:0;border-radius:${w.h / 2}px;background:${w.bg}"></div><div class="sl-fill" style="width:${f}%;border-radius:${w.h / 2}px;background:${w.accent}"></div><div class="sl-knob" style="left:${f}%;width:${k}px;height:${k}px"></div>`; }
  else if (t == 'bar') { st.background = w.bg; st.borderRadius = w.radius + 'px'; st.overflow = 'hidden'; el.innerHTML = `<div style="width:${frac(w) * 100}%;height:100%;background:${w.accent};border-radius:${w.radius}px"></div>`; }
  else if (t == 'arc') { const s = Math.min(w.w, w.h), th = Math.min(w.thick, s / 2), r = s / 2 - th / 2, c = s / 2, f = frac(w); el.innerHTML = `<svg viewBox="0 0 ${s} ${s}"><path d="${arcD(c, c, r, 135, 405)}" stroke="${w.bg}" stroke-width="${th}" fill="none" stroke-linecap="round"/>${f > 0 ? `<path d="${arcD(c, c, r, 135, 135 + 270 * f)}" stroke="${w.accent}" stroke-width="${th}" fill="none" stroke-linecap="round"/>` : ''}</svg>${w.showValue ? `<div class="arc-val" style="color:${w.fg};font-size:${w.font}px">${R(+w.value)}</div>` : ''}`; }
  else if (t == 'checkbox') { const b = R(w.h * .82); el.innerHTML = `<div class="cb" style="color:${w.fg};font-size:${w.font}px"><div class="cb-box" style="width:${b}px;height:${b}px;border-radius:${R(b * .28)}px;${w.checked ? `background:${w.accent}` : 'box-shadow:inset 0 0 0 2px #C9CDD6'}"></div><span>${esc(w.text)}</span></div>`; }
  else if (t == 'icon') { el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="${w.fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(E.ICONS[w.icon] || E.ICONS.home)[0]}</svg>`; }
  else if (t == 'dropdown') { st.background = w.bg; st.borderRadius = w.radius + 'px'; st.boxShadow = 'inset 0 0 0 1px rgba(16,24,40,.12)'; el.innerHTML = `<div class="dd" style="color:${w.fg};font-size:${w.font}px"><span>${esc(String(w.options || '').split('\n')[0])}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg></div>`; }
  else if (t == 'chart') { st.background = w.bg; st.borderRadius = w.radius + 'px'; const v = E.nums(w.data), n = Math.max(v.length, 2), mn = Math.min(...v, 0), mx = Math.max(...v, 1), pd = 8; const pts = v.map((y, i) => (pd + i * (w.w - 2 * pd) / (n - 1)).toFixed(1) + ',' + (w.h - pd - (y - mn) / ((mx - mn) || 1) * (w.h - 2 * pd)).toFixed(1)).join(' '); el.innerHTML = `<svg viewBox="0 0 ${w.w} ${w.h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${w.accent}" stroke-width="2"/></svg>`; }
  else if (t == 'spinner') { const s = Math.min(w.w, w.h), th = w.thick, r = s / 2 - th / 2, c = s / 2; el.innerHTML = `<svg viewBox="0 0 ${s} ${s}"><circle cx="${c}" cy="${c}" r="${r}" stroke="${w.bg}" stroke-width="${th}" fill="none"/><path d="${arcD(c, c, r, -90, 10)}" stroke="${w.accent}" stroke-width="${th}" fill="none" stroke-linecap="round"/></svg>`; }
  else if (t == 'led') { st.borderRadius = '50%'; st.background = w.checked ? w.accent : w.accent + '55'; }
  else if (t == 'shape' || t == 'animation') { const c = document.createElement('canvas'), pic = t == 'shape' ? E.goodPicture(w) : (E.goodFrames(w) || {pics: []}).pics[0]; if (pic) { c.width = pic.w; c.height = pic.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(E.picPixels(pic)), pic.w, pic.h), 0, 0); c.style.cssText = 'width:100%;height:100%;display:block'; el.append(c); } }
  else if (t == 'image') { const pic = E.pictureOf(w); if (pic && !pic.error) el.innerHTML = `<img src="${esc(w.image.src)}" alt="" style="width:100%;height:100%;display:block">`; else { st.background = '#E4E6EB'; st.borderRadius = '12px'; el.innerHTML = `<span style="margin:auto;color:#8D93A1">${ico(I.img)}</span>`; st.display = 'flex'; } }
  else if (t == 'roller') { const o = String(w.options).split('\n'), sel = Math.max(0, Math.min(o.length - 1, R(w.value || 0))); st.background = w.bg; st.borderRadius = w.radius + 'px'; st.overflow = 'hidden'; st.display = 'flex'; st.flexDirection = 'column'; st.justifyContent = 'center'; st.fontSize = w.font + 'px'; st.color = w.fg; el.innerHTML = o.map((x, i) => Math.abs(i - sel) > 1 ? '' : `<div style="text-align:center;padding:4px 0;${i == sel ? 'background:' + w.accent + ';color:#fff' : 'opacity:.6'}">${esc(x)}</div>`).join(''); }
  else if (t == 'tabs') { const a = E.tabArea(w), low = w.valign == 'bottom', sel = E.tabSel(w); el.innerHTML = `<div style="position:absolute;left:0;right:0;${low ? 'bottom' : 'top'}:0;height:${w.h - a.h}px;display:flex;background:${w.bg};font-size:${w.font}px">${E.tabNames(w).map((n, i) => `<span style="flex:1;display:grid;place-items:center;white-space:nowrap;overflow:hidden;color:${i == sel ? w.accent : w.fg};${i == sel ? `box-shadow:inset 0 ${low ? 3 : -3}px ${w.accent}` : ''}">${esc(n)}</span>`).join('')}</div>`; }
  else if (t == 'table') { const l = E.tableLayout(w); st.background = w.bg; st.borderRadius = w.radius + 'px'; st.overflow = 'hidden'; el.innerHTML = l.rows.map(r => `<div style="display:flex;border-bottom:1px solid ${w.borderColor};color:${w.fg};font-size:${w.font}px;line-height:${E.lhOf(w)}px">${l.cols.map((c, i) => `<span style="box-sizing:border-box;width:${c}px;padding:${l.top}px 12px ${l.bottom}px">${esc(r[i] || '')}</span>`).join('')}</div>`).join(''); }
  else if (t == 'textarea') { st.background = w.bg; st.borderRadius = w.radius + 'px'; st.boxShadow = 'inset 0 0 0 2px #E4E6EB'; st.fontSize = w.font + 'px'; st.color = '#A0A6B1'; st.padding = '0 12px'; st.display = 'flex'; st.alignItems = w.oneLine ? 'center' : 'flex-start'; el.textContent = w.text; }
  else if (t == 'keyboard') { st.background = w.bg; st.display = 'grid'; st.gridTemplateColumns = 'repeat(10,1fr)'; st.gap = '4px'; st.padding = '6px'; el.innerHTML = 'qwertyuiopasdfghjkl zxcvbnm'.split('').map(k => `<span style="background:${w.accent};color:${w.fg};border-radius:${w.radius}px;display:grid;place-items:center;font-size:${w.font}px">${k == ' ' ? '' : k}</span>`).join(''); }
  return el;
}

/* ---------------- canvas / stage ---------------- */
const scrEl = $('#screen'), ovl = $('#overlay'), vp = $('#viewport');
function bezel() { const b = S.p.board; return R(clamp(Math.max(b.w, b.h) * .035, 10, 26)); }
function renderCanvas() {
  const b = S.p.board, bz = bezel(), fw = b.w + 2 * bz, fh = b.h + 2 * bz, s = cur();
  const fr = $('#frame'); fr.style.width = fw + 'px'; fr.style.height = fh + 'px'; fr.style.borderRadius = b.round ? '50%' : R(bz * 1.6) + 'px';
  const sw = $('#screenwrap'); sw.style.left = bz + 'px'; sw.style.top = bz + 'px'; sw.style.width = b.w + 'px'; sw.style.height = b.h + 'px'; sw.style.borderRadius = b.round ? '50%' : R(bz * .5) + 'px'; $('#tint').style.background = E.tintOf(b);
  if (engineState != 'on') scrEl.style.background = s.bg;
  scrEl.replaceChildren(...s.widgets.map(wEl));
  renderTabs(); applyZoom();
  if (engineState == 'on') syncCurrent();
}
function applyZoom() {
  const b = S.p.board, bz = bezel(), fw = b.w + 2 * bz, fh = b.h + 2 * bz, z = S.zoom;
  $('#stage').style.transform = `scale(${z})`; $('#stagebox').style.width = fw * z + 'px'; $('#stagebox').style.height = fh * z + 'px';
  $('#stage').style.setProperty('--iz', 1 / z); $('#zoomV').textContent = R(z * 100) + '%';
  tune();
}
// The visible canvas is the window minus the panels and bars. The same sizes drive .stagewrap's padding.
function canvasArea() {
  const cs = getComputedStyle($('#app')), v = k => parseFloat(cs.getPropertyValue(k)) || 0, mob = isMob();
  const w = vp.clientWidth - v('--lw') - v('--rw') - 2 * (mob ? 12 : 36);
  const h = vp.clientHeight - v('--top') - (mob ? 16 : 32) - (S.code ? innerHeight * .42 + (mob ? 80 : 24) : v('--dock') + (mob ? 12 : 24));
  return {w: Math.max(80, w), h: Math.max(80, h)};
}
function fit() { const b = S.p.board, bz = bezel(), a = canvasArea(); S.zoom = Math.floor(clamp(Math.min(a.w / (b.w + 2 * bz), a.h / (b.h + 2 * bz)), .15, 4) * 100) / 100; S.lastFit = true; applyZoom(); renderOverlay(); }
function setZoom(z, at) {
  const old = S.zoom, st = $('#stage'); let p = null;
  if (at) { const r = st.getBoundingClientRect(); p = {x: (at.x - r.left) / old, y: (at.y - r.top) / old}; }
  S.zoom = clamp(R(z * 100) / 100, .15, 8); S.lastFit = false; applyZoom(); renderOverlay();
  if (p) { const r = st.getBoundingClientRect(); vp.scrollLeft += r.left + p.x * S.zoom - at.x; vp.scrollTop += r.top + p.y * S.zoom - at.y; }
}

/* ---------------- screen tabs ---------------- */
const tabBox = $('#scrTabs');
function renderTabs() {
  const key = JSON.stringify([S.p.cur, S.p.screens.map(s => [s.id, s.name])]);
  if (tabBox.dataset.key == key) return;
  tabBox.dataset.key = key;
  tabBox.innerHTML = S.p.screens.map(s => `<button class="stab${s.id == S.p.cur ? ' on' : ''}" role="tab" aria-selected="${s.id == S.p.cur}" data-id="${s.id}">${esc(s.name)}</button>`).join('') + `<button class="tbtn" id="newScr" title="New screen" aria-label="New screen">${ico(I.plus)}</button>`;
  tabBox.querySelector('.on').scrollIntoView({block: 'nearest', inline: 'nearest'});
}
tabBox.addEventListener('click', e => {
  if (e.target.closest('#newScr')) { newScreen(); return; }
  const t = e.target.closest('.stab'); if (t && t.dataset.id != S.p.cur) goScreen(t.dataset.id);
});
tabBox.addEventListener('dblclick', e => { if (!e.target.closest('input,#newScr')) renameScreen(cur()); });
tabBox.addEventListener('contextmenu', e => { const t = e.target.closest('.stab'); if (t) { e.preventDefault(); screenMenu(S.p.screens.find(s => s.id == t.dataset.id), e.clientX, e.clientY); } });
function renameIn(el, value, done) {
  const inp = h(`<input class="renamer" value="${esc(value)}" aria-label="Name" spellcheck="false">`); el.replaceWith(inp); inp.focus(); inp.select();
  let over = false; const fin = ok => { if (over) return; over = true; done(ok ? inp.value.trim() : value); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key == 'Enter') fin(true); if (e.key == 'Escape') fin(false); });
  inp.addEventListener('blur', () => fin(true));
}
function setScreenName(s, name) { if (name && name != s.name) mutate(() => { s.name = E.uniqueName({screens: S.p.screens.filter(x => x != s)}, name); }); else { tabBox.dataset.key = ''; renderTabs(); if (S.left == 'screens') renderLeft(); } }
function renameScreen(s) { if (s.id != S.p.cur) goScreen(s.id); const el = tabBox.querySelector('.stab.on'); if (el) renameIn(el, s.name, v => setScreenName(s, v)); }
function newScreen() { mutate(() => { const s = E.mkScreen(S.p, 'Screen', cur().bg); S.p.cur = s.id; S.sel = null; }); }
function dupScreen(s) { mutate(() => { const n = JSON.parse(JSON.stringify(s)); n.id = 's' + (++S.p.seq); n.name = E.uniqueName(S.p, s.name + ' copy'); n.widgets.forEach(w => w.id = 'w' + (++S.p.seq)); S.p.screens.splice(S.p.screens.indexOf(s) + 1, 0, n); S.p.cur = n.id; S.sel = null; }); }
function delScreen(s) { mutate(() => { S.p.screens = S.p.screens.filter(x => x != s); S.p.screens.forEach(x => x.widgets.forEach(w => { if (w.onTap && w.onTap.to == s.id) w.onTap = null; })); fixSel(); S.sel = null; }); toast(keys('Deleted ' + s.name + '. ⌘Z brings it back.')); }
function moveScreen(s, by) { mutate(() => { const a = S.p.screens, i = a.indexOf(s); a.splice(i, 1); a.splice(i + by, 0, s); }); }
function screenMenu(s, x, y) {
  const i = S.p.screens.indexOf(s), n = S.p.screens.length;
  menu(x, y, [{i: 'pencil', n: 'Rename', run: () => renameScreen(s)}, {i: 'dup', n: 'Duplicate', run: () => dupScreen(s)}, {i: 'left', n: 'Move left', off: !i, run: () => moveScreen(s, -1)}, {i: 'right', n: 'Move right', off: i == n - 1, run: () => moveScreen(s, 1)}, '-', {i: 'trash', n: 'Delete', bad: 1, off: n < 2, run: () => delScreen(s)}]);
}

function issueBoxes() {
  if (S.left != 'doctor' || S.mode != 'design' || $('#app').classList.contains('lclosed')) return '';
  const s = cur();
  return DOC.filter(i => i.screen == s.id && i.widget).map(i => { const w = s.widgets.find(x => x.id == i.widget); return w && E.showing(s, w) ? `<div class="issuebox ${i.sev}" style="left:${w.x - 3}px;top:${w.y - 3}px;width:${w.w + 6}px;height:${w.h + 6}px"></div>` : ''; }).join('');
}
const HANDLES = {nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5]};
const boxOf = ws => { const x = Math.min(...ws.map(w => w.x)), y = Math.min(...ws.map(w => w.y)); return {x, y, w: Math.max(...ws.map(w => w.x + w.w)) - x, h: Math.max(...ws.map(w => w.y + w.h)) - y}; };
function renderOverlay(guides) {
  if (ovl.querySelector('.inline-edit')) return;
  if (S.mode != 'design') { ovl.innerHTML = ''; return; }
  const at = (c, b) => `<div class="${c}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"></div>`;
  const ws = selWs().filter(w => E.showing(cur(), w)), one = ws.length == 1 ? ws[0] : null, hv = S.hover && !selIds().includes(S.hover) && cur().widgets.find(x => x.id == S.hover);
  let html = (S.grid ? '<div class="gridov"></div>' : '') + issueBoxes();
  if (hv && E.showing(cur(), hv)) html += at('hoverbox', hv);
  html += ws.map(w => at('selbox', w)).join('');
  if (one && !one.locked) for (const k in HANDLES) { if (E.SQUARE[one.type] && k.length == 1) continue; html += `<div class="hd" data-h="${k}" style="left:${one.x + one.w * HANDLES[k][0]}px;top:${one.y + one.h * HANDLES[k][1]}px"></div>`; }
  if (ws.length) { const b = boxOf(ws); if (!one) html += at('groupbox', b); html += `<div class="sizetag" style="left:${b.x + b.w / 2}px;top:${b.y + b.h}px;margin-top:calc(8px * var(--iz))">${b.w} × ${b.h}</div>`; }
  const own = cur().guides; if (own) html += own.v.map((v, i) => `<div class="gline v" data-g="v${i}" style="left:${v}px"></div>`).join('') + own.h.map((v, i) => `<div class="gline h" data-g="h${i}" style="top:${v}px"></div>`).join('');
  for (const g of guides || []) html += g.v != null ? `<div class="guide v" style="left:${g.v}px"></div>` : `<div class="guide h" style="top:${g.h}px"></div>`;
  ovl.innerHTML = html;
}
function pt(e) { const r = scrEl.getBoundingClientRect(); return {x: (e.clientX - r.left) / S.zoom, y: (e.clientY - r.top) / S.zoom}; }
function snapMove(w, nx, ny, others) {
  const T = 6 / S.zoom, b = S.p.board, g = [], tx = [0, b.w / 2, b.w], ty = [0, b.h / 2, b.h];
  for (const o of others) { tx.push(o.x, o.x + o.w / 2, o.x + o.w); ty.push(o.y, o.y + o.h / 2, o.y + o.h); }
  if (cur().guides) { tx.push(...cur().guides.v); ty.push(...cur().guides.h); }
  let bx = null, bdx = T; for (const off of [0, w.w / 2, w.w]) for (const t of tx) { const d = Math.abs(nx + off - t); if (d < bdx) { bdx = d; bx = [t - off, t]; } }
  let by = null, bdy = T; for (const off of [0, w.h / 2, w.h]) for (const t of ty) { const d = Math.abs(ny + off - t); if (d < bdy) { bdy = d; by = [t - off, t]; } }
  if (bx) { nx = bx[0]; g.push({v: bx[1]}); } else if (S.grid) nx = R(nx / 8) * 8;
  if (by) { ny = by[0]; g.push({h: by[1]}); } else if (S.grid) ny = R(ny / 8) * 8;
  return {x: R(nx), y: R(ny), g};
}
let drag = null, liveQ = false, liveAll = false;
function liveSync(moved) {
  if (!moved || moved.some(w => w.type == 'tabs')) liveAll = true;
  if (liveQ) return; liveQ = true;
  requestAnimationFrame(() => {
    const all = liveAll; liveQ = liveAll = false; if (engineState != 'on') return;
    // Dragging only moves things, so animations keep playing.
    if (all) { syncCurrent(); return; }
    const q = drawn(), s = q.screens.find(x => x.id == cur().id), ids = selIds();
    ENG.exec(E.moveScript(q, s, s.widgets.filter(w => ids.includes(w.id)))); ENG.synced.delete(cur().id);
  });
}
function hitAt(p) { const ws = cur().widgets; for (let i = ws.length - 1; i >= 0; i--) { const w = ws[i]; if (p.x >= w.x && p.y >= w.y && p.x <= w.x + w.w && p.y <= w.y + w.h && E.showing(cur(), w)) return w; } return null; }
// Widgets grouped together are selected and moved as one. Opening a group with a double click reaches a single one.
const bunchIds = w => w.bunch ? cur().widgets.filter(o => o.bunch == w.bunch).map(o => o.id) : [w.id];
const withBunch = ids => [...new Set(ids.flatMap(id => { const w = cur().widgets.find(x => x.id == id); return w ? bunchIds(w) : []; }))];
function bunch() { const ws = selWs(); if (ws.length > 1) mutate(() => { const g = 'g' + (++S.p.seq); ws.forEach(w => { w.bunch = g; }); }); }
function unbunch() { const ws = selWs().filter(w => w.bunch); if (ws.length) mutate(() => ws.forEach(w => { delete w.bunch; })); }
function pick(ids) { S.sel = ids[0] || null; S.more = ids.slice(1); renderSel(); }
function toggleSel(id) { const ids = selIds(); pick(ids.includes(id) ? ids.filter(x => x != id) : [...ids, id]); }
const adding = e => e.shiftKey || (MAC ? e.metaKey : e.ctrlKey);
// Pressing on the canvas ends typing, so shortcuts like Delete and ⌘Z act on the design.
function endTyping() { const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) ae.blur(); }
scrEl.addEventListener('pointerdown', e => {
  if (S.mode == 'preview') { previewPointer(e, true); return; }
  if (e.button !== 0) return;
  endTyping();
  const p = pt(e), w = hitAt(p);
  if (!w) { if (e.pointerType == 'touch') pick([]); else selectBox(e); return; }
  if (adding(e)) { const b = bunchIds(w), ids = selIds(); if (b.length > 1) pick(b.every(id => ids.includes(id)) ? ids.filter(id => !b.includes(id)) : [...new Set([...ids, ...b])]); else toggleSel(w.id); return; }
  const inGroup = S.more.length && selIds().includes(w.id);
  if (!inGroup && S.sel != w.id) pick(cur().widgets.some(o => o.id == S.sel && o.bunch && o.bunch == w.bunch && !S.more.length) ? [w.id] : [w.id, ...bunchIds(w).filter(id => id != w.id)]);
  if (w.locked) return;
  e.preventDefault();
  const ws = selWs().filter(x => !x.locked);
  drag = {kind: 'move', w, ws, from: ws.map(x => [x.x, x.y]), box: boxOf(ws), inGroup, sx: p.x, sy: p.y, moved: false, hold: E.holdPages(cur()), others: (all => cur().widgets.filter(o => !all.includes(o) && E.showing(cur(), o)))(E.withPages(cur(), ws))};
  scrEl.setPointerCapture(e.pointerId);
});
// Dragging over empty canvas selects what the box touches; cards only count when they are fully inside it.
function selectBox(e) {
  const keep = adding(e) ? selIds() : [], x0 = e.clientX, y0 = e.clientY; let el = null;
  if (!keep.length && S.sel) pick([]);
  const move = ev => {
    if (!el) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; el = h('<div class="marq"></div>'); $('#app').appendChild(el); }
    const l = Math.min(x0, ev.clientX), t = Math.min(y0, ev.clientY), w = Math.abs(ev.clientX - x0), hh = Math.abs(ev.clientY - y0);
    Object.assign(el.style, {left: l + 'px', top: t + 'px', width: w + 'px', height: hh + 'px'});
    const a = pt({clientX: l, clientY: t}), b = pt({clientX: l + w, clientY: t + hh});
    const hits = cur().widgets.filter(o => E.showing(cur(), o) && !o.locked && (o.type == 'panel' || o.type == 'tabs' ? o.x >= a.x && o.y >= a.y && o.x + o.w <= b.x && o.y + o.h <= b.y : o.x < b.x && o.y < b.y && o.x + o.w > a.x && o.y + o.h > a.y));
    const ids = withBunch([...keep, ...hits.map(o => o.id)]); if (ids.join() != selIds().join()) pick(ids);
  };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (el) el.remove(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
scrEl.addEventListener('pointermove', e => {
  if (S.mode == 'preview') { previewPointer(e, null); return; }
  if (!drag) { const w = hitAt(pt(e)); const id = w ? w.id : null; if (id != S.hover) { S.hover = id; renderOverlay(); } return; }
  onMove(e);
});
scrEl.addEventListener('pointerleave', () => { if (S.hover) { S.hover = null; renderOverlay(); } });
// Guide lines: drag one to move it, and off the screen to remove it.
function addGuide(side, at) { mutate(() => { const s = cur(), g = s.guides = s.guides || {v: [], h: []}; if (g[side].length < 20) g[side].push(R(clamp(at, 0, side == 'v' ? BW() : BH()))); }); }
function clearGuides() { mutate(() => { delete cur().guides; }); }
ovl.addEventListener('pointerdown', e => {
  const l = e.target.closest('.gline'); if (!l) return;
  e.preventDefault(); e.stopPropagation(); push();
  const side = l.dataset.g[0], i = +l.dataset.g.slice(1), max = side == 'v' ? BW() : BH(), g = cur().guides;
  ovl.setPointerCapture(e.pointerId);
  const move = ev => { const p = pt(ev); g[side][i] = R(clamp(side == 'v' ? p.x : p.y, -20, max + 20)); renderOverlay(); };
  const up = () => { ovl.removeEventListener('pointermove', move); ovl.removeEventListener('pointerup', up); ovl.removeEventListener('pointercancel', up); if (g[side][i] < 0 || g[side][i] > max) g[side].splice(i, 1); if (!g.v.length && !g.h.length) delete cur().guides; save(); renderAll(); };
  ovl.addEventListener('pointermove', move); ovl.addEventListener('pointerup', up); ovl.addEventListener('pointercancel', up);
}, true);
ovl.addEventListener('pointerdown', e => {
  const hd = e.target.closest('.hd'); if (!hd) return; const w = selW(); if (!w) return;
  e.preventDefault(); e.stopPropagation(); const p = pt(e);
  drag = {kind: 'resize', h: hd.dataset.h, w, sx: p.x, sy: p.y, o: {x: w.x, y: w.y, w: w.w, h: w.h}, moved: false, hold: E.holdPages(cur())};
  ovl.setPointerCapture(e.pointerId);
});
function onMove(e) {
  if (!drag) return;
  const p = pt(e), w = drag.w; let dx = p.x - drag.sx, dy = p.y - drag.sy, g = [];
  if (!drag.moved) { if (Math.hypot(dx, dy) * S.zoom < 3) return; drag.moved = true; push(); }
  if (drag.kind == 'move') {
    const b = drag.box, r = e.altKey ? {x: R(b.x + dx), y: R(b.y + dy), g: []} : snapMove(b, b.x + dx, b.y + dy, drag.others);
    drag.ws.forEach((x, i) => { x.x = drag.from[i][0] + r.x - b.x; x.y = drag.from[i][1] + r.y - b.y; }); g = r.g;
  } else {
    const o = drag.o, hh = drag.h; let x = o.x, y = o.y, ww = o.w, hgt = o.h;
    if (S.grid && !e.altKey) { const ex = o.x + (hh.includes('e') ? o.w : 0), ey = o.y + (hh.includes('s') ? o.h : 0); dx = R((ex + dx) / 8) * 8 - ex; dy = R((ey + dy) / 8) * 8 - ey; }
    if (hh.includes('e')) ww = o.w + dx; if (hh.includes('s')) hgt = o.h + dy; if (hh.includes('w')) { ww = o.w - dx; x = o.x + dx; } if (hh.includes('n')) { hgt = o.h - dy; y = o.y + dy; }
    if (E.SQUARE[w.type] || e.shiftKey) { const s = Math.max(ww, hgt * (o.w / o.h)); ww = s; hgt = s * (o.h / o.w); if (hh.includes('w')) x = o.x + o.w - ww; if (hh.includes('n')) y = o.y + o.h - hgt; }
    w.w = Math.max(6, R(ww)); w.h = Math.max(4, R(hgt)); w.x = R(Math.min(x, o.x + o.w - 6)); w.y = R(Math.min(y, o.y + o.h - 4));
  }
  drag.hold(); redraw(drag.ws || [w]); renderOverlay(g); liveInspector(); liveSync(drag.kind == 'move' && drag.ws);
}
// Changing tabs can move or show anything on them, so everything is drawn again.
function redraw(ws) { if (ws.some(w => w.type == 'tabs')) scrEl.replaceChildren(...cur().widgets.map(wEl)); else ws.forEach(w => { const el = scrEl.querySelector(`[data-id="${w.id}"]`); if (el) el.replaceWith(wEl(w)); }); }
function onUp() { if (!drag) return; const d = drag; drag = null; if (d.moved) { if (d.kind == 'move') d.ws.forEach(w => E.dropIn(cur(), w)); save(); renderAll(); } else if (d.inGroup) pick([d.w.id, ...bunchIds(d.w).filter(id => id != d.w.id)]); else { const i = d.kind == 'move' ? tabAt(d.w, d) : -1; if (i >= 0 && i != E.tabSel(d.w)) mutate(() => { d.w.value = i; }); else renderOverlay(); } }
function tabAt(w, p) { if (w.type != 'tabs') return -1; const a = E.tabArea(w), n = E.tabNames(w).length; return p.sy >= a.y && p.sy < a.y + a.h ? -1 : clamp(Math.floor((p.sx - w.x) / w.w * n), 0, n - 1); }
// Opens the tab a widget is on, so choosing it in a list always shows it.
function reveal(w) { const t = w && E.tabOf(cur(), w); if (!t || t.page == E.tabSel(t.tabs)) return false; t.tabs.value = t.page; save(); renderAll(); return true; }
ovl.addEventListener('pointermove', onMove);
scrEl.addEventListener('pointerup', e => { if (S.mode == 'preview') { previewPointer(e, false); return; } onUp(); });
ovl.addEventListener('pointerup', onUp); scrEl.addEventListener('pointercancel', onUp); ovl.addEventListener('pointercancel', onUp);
scrEl.addEventListener('dblclick', e => { if (S.mode != 'design') return; const w = hitAt(pt(e)); if (w && w.bunch && S.more.length) { pick([w.id]); return; } if (w && 'text' in w && !w.locked) inlineEdit(w); else if (w && drawable(w) && w.type != 'shape') openStudio(w); });
function inlineEdit(w) {
  renderOverlay();
  const inp = document.createElement('input'); inp.className = 'inline-edit'; inp.value = w.text;
  Object.assign(inp.style, {left: w.x + 'px', top: w.y + 'px', width: Math.max(w.w, 80) + 'px', height: Math.max(w.h, 28) + 'px', fontSize: (w.font || 16) + 'px'});
  ovl.appendChild(inp); inp.focus(); inp.select();
  let done = false; const fin = ok => { if (done) return; done = true; inp.remove(); if (ok && inp.value !== w.text) mutate(() => { w.text = inp.value; }); else renderOverlay(); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key == 'Enter') fin(true); if (e.key == 'Escape') fin(false); });
  inp.addEventListener('blur', () => fin(true));
}
let pdown = false, pdownAt = 0, prelT = 0;
function actNote(v) { const a = E.actionName(v); return a ? `Runs <code>ui_action_${a}()</code>` : ''; }
// What the export's function for this reading does to the widget.
function liveNote(w, v) {
  const n = E.actionName(v); if (!n) return '';
  const l = E.liveValues({screens: S.p.screens.map(s => ({...s, widgets: s.widgets.map(x => x == w ? {...x, live: n} : x)}))}).find(x => x.name == n), f = w.type == 'label' && E.numberIn(w.text);
  return `<code>ui_set_${n}(${l.text ? 'text' : 'value'})</code> ${w.type != 'label' ? 'sets it' : f ? `replaces ${esc(f.number)}` : l.text ? 'replaces the text. To show a number, write one, like 21.5 °C' : 'replaces the text'}`;
}
// Try it: move each reading by hand and watch the screens follow, on the same engine and with the same sums as the board.
const liveNow = {values: {}, charts: new Map()};
function liveRange(l) {
  const w = l.uses.map(u => u.w), r = w.find(x => x.type == 'arc' || x.type == 'bar' || x.type == 'slider'), o = w.find(x => x.type == 'dropdown' || x.type == 'roller'), lab = w.find(x => x.type == 'label' && E.numberIn(x.text)), ch = w.find(x => x.type == 'chart');
  const f = lab && E.numberIn(lab.text), step = f ? 10 ** -f.decimals : 1, n = f ? +f.number : r ? r.value : ch ? +String(ch.data).split(',').pop() || 0 : 0;
  if (r) return {min: r.min, max: r.max, step, value: clamp(n, r.min, r.max)};
  if (o) return {min: 0, max: Math.max(1, String(o.options).split('\n').length - 1), step: 1, value: o.type == 'roller' ? +o.value || 0 : 0};
  if (!f && !ch && !lab && !w.some(x => x.type == 'label')) return null;
  return {min: Math.min(0, n * 2), max: Math.max(10, n * 2), step, value: n};
}
function setLive(name, v) { liveNow.values[name] = v; if (ENG) ENG.exec(E.liveScript(S.p, name, v, liveNow.charts)); }
function renderLive(all) {
  rb.innerHTML = `<div class="insp-h">${ico(E.TYPES.arc.i)}<b>Live data</b></div><div class="sec live">${all.map((l, i) => {
    const r = !l.text && liveRange(l), was = liveNow.values[l.name], name = l.name.replace(/_/g, ' '), v = was == null ? (l.text ? l.uses[0].w.text : r ? r.value : l.uses[0].w.checked ? 1 : 0) : was;
    return `<div class="frow"><span class="lbl" title="${l.name}">${name}</span>${l.text ? `<input class="fld" data-live="${i}" value="${esc(v)}" maxlength="80" aria-label="${name}">` : r ? `<div class="rangef"><input type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${v}" data-live="${i}" style="--p:${(v - r.min) / (r.max - r.min) * 100}%" aria-label="${name}"><span>${v}</span></div>` : `<button class="toggle${v ? ' on' : ''}" data-live="${i}" role="switch" aria-checked="${!!v}" aria-label="${name}"></button>`}</div>`;
  }).join('')}</div>`;
  rb.querySelectorAll('[data-live]').forEach(x => {
    const l = all[x.dataset.live];
    if (x.tagName == 'BUTTON') x.onclick = () => { const on = x.classList.toggle('on'); x.setAttribute('aria-checked', on); setLive(l.name, on ? 1 : 0); };
    else x.oninput = () => { if (x.type == 'range') { x.nextElementSibling.textContent = x.value; x.style.setProperty('--p', (x.value - x.min) / (x.max - x.min) * 100 + '%'); } setLive(l.name, x.type == 'range' ? +x.value : x.value); };
  });
}
function previewPointer(e, down) {
  if (!ENG) return;
  const p = pt(e), x = clamp(p.x, 0, BW() - 1), y = clamp(p.y, 0, BH() - 1), touch = down => ENG.pointer(x * ENG.w / BW(), y * ENG.h / BH(), down);
  if (down === true) { if (riseAt) riseAt = -1; clearTimeout(prelT); pdown = true; pdownAt = performance.now(); scrEl.setPointerCapture(e.pointerId); touch(true); ENG.tick(1); return; }
  if (down === false) {
    pdown = false;
    const held = performance.now() - pdownAt, wait = Math.max(0, 70 - held);
    touch(true);
    prelT = setTimeout(() => { touch(false); }, wait);
    const on = w => { const t = E.tabOf(cur(), w); return !w.hidden && (!t || (!t.tabs.hidden && ENG.value(E.sid(t.tabs.id)) == t.page)); }, hit = [...cur().widgets].reverse().find(w => on(w) && x >= w.x && y >= w.y && x < w.x + w.w && y < w.y + w.h), act = hit && E.actionOf(hit);
    if (act) toast('On your board, this runs ui_action_' + act + '()');
    return;
  }
  if (pdown) touch(true);
}
vp.addEventListener('dragover', e => { if ([...e.dataTransfer.types].some(t => t == 'text/epixo' || t == 'Files')) { e.preventDefault(); $('#frame').classList.add('drop-hint'); } });
vp.addEventListener('dragleave', e => { if (e.target == vp) $('#frame').classList.remove('drop-hint'); });
vp.addEventListener('drop', e => {
  const t = e.dataTransfer.getData('text/epixo'), files = [...(e.dataTransfer.files || [])], f = files.find(x => /^image\//.test(x.type)), film = files.filter(x => MOVING.test(x.type) || /^image\//.test(x.type));
  $('#frame').classList.remove('drop-hint');
  if (S.mode == 'design' && (film.length > 1 || film.some(x => MOVING.test(x.type)))) { e.preventDefault(); openStudio(null, film, pt(e)); return; }
  if (f && S.mode == 'design') { e.preventDefault(); addPicture(f, pt(e)); return; }
  if (!t) return; e.preventDefault(); addWidget(t, pt(e));
});
document.addEventListener('paste', e => {
  if (S.mode != 'design' || $('#modalRoot').children.length || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;
  const f = [...((e.clipboardData && e.clipboardData.files) || [])].find(x => /^image\//.test(x.type));
  if (f) { e.preventDefault(); if (MOVING.test(f.type)) openStudio(null, [f]); else addPicture(f); }
});
// Pictures are stored as PNG at up to 800 px, then scaled to the widget's exact size when drawn and exported.
async function loadPicture(file) {
  if (!/^image\//.test(file.type)) throw new Error('Choose a picture file.');
  let src;
  try { src = await createImageBitmap(file); } catch (e) { const img = new Image(); img.src = URL.createObjectURL(file); await img.decode(); src = img; }
  const nw = src.width || 256, nh = src.height || 256, most = Math.min(800, Math.max(BW(), BH())), k = Math.min(1, most / Math.max(nw, nh));
  // Photos are large as PNG. When one is too large to save with the project, a smaller copy is kept.
  for (let z = k; ; z *= .75) {
    const w = Math.max(1, Math.round(nw * z)), h = Math.max(1, Math.round(nh * z)), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
    const url = c.toDataURL('image/png'); if (url.length < 400000 || Math.max(w, h) <= 200) return {src: url, w, h};
  }
}
function fitPicture(pw, ph, bw, bh) { const k = Math.min(1, bw / pw, bh / ph); return [Math.max(4, Math.round(pw * k)), Math.max(4, Math.round(ph * k))]; }
async function setPicture(w, file) {
  try {
    const p = await loadPicture(file), cx = w.x + w.w / 2, cy = w.y + w.h / 2, [nw, nh] = fitPicture(p.w, p.h, Math.max(w.w, 48), Math.max(w.h, 48));
    mutate(() => { w.image = {src: p.src}; delete w.layers; w.w = nw; w.h = nh; w.x = R(cx - nw / 2); w.y = R(cy - nh / 2); });
  } catch (e) { toast(e.message || 'That picture could not be opened.'); }
}
async function addPicture(file, at) {
  try {
    const p = await loadPicture(file), b = S.p.board, [nw, nh] = fitPicture(p.w, p.h, b.w * .5, b.h * .5), c = at || {x: b.w / 2, y: b.h / 2};
    mutate(() => { const w = E.mkW(S.p, 'image', {w: nw, h: nh, x: R(clamp(c.x - nw / 2, 0, b.w - nw)), y: R(clamp(c.y - nh / 2, 0, b.h - nh)), image: {src: p.src}}); w.name = E.uniqueWidgetName(cur(), (file.name || 'Picture').replace(/\.[a-z0-9]+$/i, '').replace(/[^A-Za-z0-9]/g, '') || 'Picture', w); cur().widgets.push(w); E.settle(cur(), w); S.sel = w.id; });
    toast('Picture added');
  } catch (e) { toast(e.message || 'That picture could not be opened.'); }
}
// The studio draws pictures and animations. It downloads the first time it is needed.
const STUDIO_DIR = 'studio/', MOVING = /^video\/|^image\/gif$/; let studio = null;
const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = STUDIO_DIR + f; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
const loadStudio = () => studio = studio || (async () => {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = STUDIO_DIR + 'studio.css'; const styled = new Promise((ok, no) => { css.onload = ok; css.onerror = no; }); document.head.appendChild(css);
  await script('pixels.js'); await Promise.all([script('code.js'), script('studio.js'), styled]);
  return EpixoStudio({E, I, ico, esc, h, modal, menu, toast, xBtn, saveFile, copyText, popOpen: () => !!closePop, file: f => asset(STUDIO_DIR + f),
    faces: () => [['', 'Montserrat'], ...Object.entries(E.FACES).map(([k, f]) => [k, f.n]), ...Object.entries(S.p.fonts || {}).map(([k, f]) => [k, f.n])], sizes: k => k && E.faceInfo(k).sizes || E.sizesOf(k),
    font: async (k, size) => { if (!k) return null; const b = await EpixoEngine.font(ENGINE, k + '_' + size); if (!b) throw new Error('No font'); return E.readFont(b); }, family: () => 'Montserrat',
    icons: async () => { const [n, p] = await Promise.all([iconFile('index'), iconFile('solid')]); return n.map((x, i) => ({name: x[0], find: x.join(' '), path: p[i]})); }});
})().catch(e => { studio = null; throw e; });
// Opens a widget as a drawing, or starts a new one. Files go straight to the import window.
async function openStudio(w, files, at) {
  let st; try { st = await loadStudio(); } catch (e) { toast('The studio could not be loaded. Check your connection and try again.'); return; }
  if (w && !cur().widgets.includes(w)) return;
  const b = S.p.board, scr = cur(), pid = S.p.pid; let doc;
  try { const side = clamp(R(Math.min(b.w, b.h) / 2 / 8) * 8, 16, 160); doc = w ? st.docOf(w) : st.blank(side, side); } catch (e) { toast(e.message); return; }
  return st.open({name: w ? w.name : 'Drawing', doc, board: b, bg: scr.bg, ink: E.isDark(scr.bg) ? '#FFFFFF' : '#000000', fresh: !w, files, pixelArt: Math.max(doc.w, doc.h) <= 64, save: r => {
    if (S.p.pid != pid || !S.p.screens.includes(scr) && !S.p.screens.some(s => s.id == scr.id)) return;
    mutate(() => {
      const s = S.p.screens.find(x => x.id == scr.id), old = w && s.widgets.find(x => x.id == w.id), type = r.frames > 1 ? 'animation' : 'image', art = {image: {src: r.src}, pixel: r.pixel, ...(r.colors ? {colors: r.colors} : {}), ...(r.layers ? {layers: r.layers} : {}), ...(r.frames > 1 ? {frames: r.frames, times: r.times, loops: r.loops} : {})};
      if (old) {
        const same = doc.w == r.w && doc.h == r.h, [nw, nh] = same ? [old.w, old.h] : [Math.max(4, R(old.w * r.w / doc.w)), Math.max(4, R(old.h * r.h / doc.h))], keep = {};
        for (const k of ['id', 'name', 'x', 'y', 'opacity', 'hidden', 'locked', 'page', 'group', 'onTap', 'action']) if (old[k] != null) keep[k] = old[k];
        if (old.live && old.type == type) keep.live = old.live;
        for (const k of Object.keys(old)) delete old[k]; Object.assign(old, keep, {type, w: nw, h: nh}, art); S.sel = old.id; return;
      }
      const [nw, nh] = fitPicture(r.w, r.h, b.w, b.h), c = at || {x: b.w / 2, y: b.h / 2}, n = E.mkW(S.p, type, {w: nw, h: nh, x: R(clamp(c.x - nw / 2, 0, b.w - nw)), y: R(clamp(c.y - nh / 2, 0, b.h - nh))});
      for (const k of ['motion', 'fg', 'accent', 'path', 'glyph']) delete n[k]; Object.assign(n, art); n.name = E.uniqueWidgetName(s, type == 'image' ? 'Drawing' : 'Animation', n); s.widgets.push(n); E.settle(s, n); S.sel = n.id;
    });
  }});
}
// The screen as a picture, in code for libraries that do not run LVGL.
async function screenCode() {
  if (engineState != 'on') { toast('This needs the LVGL engine.'); return; }
  let st; try { st = await loadStudio(); } catch (e) { toast('The studio could not be loaded. Check your connection and try again.'); return; }
  const scr = cur(), b = await renderPNG(scr), img = b && await createImageBitmap(b); if (!img) { toast('The screen could not be drawn.'); return; }
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
  st.openCode({name: scr.name, frames: [{px: x.getImageData(0, 0, cv.width, cv.height).data, ms: 100}], w: cv.width, h: cv.height, board: S.p.board, bg: scr.bg});
}
const STUDIO_TILES = [['draw', 'Draw', I.brush, 'drawing paint pixel studio animation frames'], ['film', 'GIF or video', '<path d="M200,40H56A16,16,0,0,0,40,56V200a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,160H56V56H200ZM112,96v64a8,8,0,0,0,12.44,6.66l48-32a8,8,0,0,0,0-13.32l-48-32A8,8,0,0,0,112,96Zm16,15,25.58,17L128,145Z"/>', 'import animation frames movie studio']];
const pickFilm = () => { const f = h('<input type="file" accept="image/gif,video/*,image/*" multiple>'); f.onchange = () => f.files.length && openStudio(null, f.files); f.click(); };
const drawable = w => ['image', 'animation', 'shape'].includes(w.type) && !w.locked;
// 'shape:star' adds that shape, and 'icon:' with a choice from the icon list adds that icon.
function addWidget(what, at) {
  const icon = what.startsWith('icon:{') && JSON.parse(what.slice(5)), [type, shape] = icon ? [icon.moving ? 'animation' : 'shape'] : what.split(':');
  const b = S.p.board, k = clamp(Math.min(b.w, b.h) / 480, .5, 1.6);
  mutate(() => {
    const d = E.TYPES[type].d, pr = {w: R(d.w * k), h: R(d.h * k)};
    if (d.font) pr.font = E.F(d.font * k); if (d.radius) pr.radius = R(d.radius * k); if (d.thick) pr.thick = Math.max(2, R(d.thick * k));
    if (icon && !icon.moving) pr.bg = E.C.ink;
    if (icon) pr.w = pr.h = R(Math.max(32, 72 * k) / 8) * 8;
    if (shape) { pr.shape = shape; if (E.LINES[shape]) pr.h = shape == 'line' ? pr.h >> 1 : pr.h; if (shape == 'polygon' || shape == 'polyline') pr.points = E.pointsOf({shape}).join(','); }
    if (type == 'switch') { pr.w = Math.max(pr.w, 44); pr.h = Math.max(pr.h, 26); }
    if (type == 'slider') { pr.w = Math.max(pr.w, 80); pr.h = Math.max(pr.h, 8); }
    pr.w = Math.min(pr.w, b.w - 8); pr.h = Math.min(pr.h, b.h - 8);
    const c = at || {x: b.w / 2, y: b.h / 2}; pr.x = R(clamp(c.x - pr.w / 2, 0, b.w - pr.w)); pr.y = R(clamp(c.y - pr.h / 2, 0, b.h - pr.h));
    if (type == 'label' || type == 'checkbox') { const tmp = Object.assign({type}, d, pr); E.fitWidget(tmp); pr.font = tmp.font; }
    if (type == 'keyboard') { pr.w = b.w; pr.h = R(clamp(b.h * .42, Math.min(b.h, 120), b.h)); pr.x = 0; pr.y = b.h - pr.h; pr.font = E.F(clamp(pr.h / 11, 12, 24)); }
    const w = S.p.board.look ? E.mkW(S.p, type, pr) : E.dress(cur(), E.mkW(S.p, type, pr)); if (icon) { E.setIcon(w, icon); if (b.look) E.oneColour(w, b.look, E.inksOf(b)); const n = icon.glyph || icon.motion; w.name = n.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join(''); } else if (shape) w.name = E.SHAPES[shape][0].replace(/\W/g, ''); w.name = E.uniqueWidgetName(cur(), w.name, w); cur().widgets.push(w); E.settle(cur(), w); S.sel = w.id;
    const on = E.tabOf(cur(), w), a = on && E.tabArea(on.tabs);
    if (a) { if (!E.SQUARE[type]) { w.w = Math.min(w.w, a.w); w.h = Math.min(w.h, a.h); } w.x = clamp(w.x, a.x, Math.max(a.x, a.x + a.w - w.w)); w.y = clamp(w.y, a.y, Math.max(a.y, a.y + a.h - w.h)); }
  });
  closeMob();
}
function goScreen(id) { if (!S.p.screens.some(s => s.id == id)) return; S.p.cur = id; S.sel = null; save(); renderAll(); }
function setMode(m) {
  const on = m == 'preview', btn = $('#playBtn');
  S.mode = m; liveNow.values = {}; liveNow.charts.clear(); if (on) { S.sel = null; S.hover = null; }
  $('#modepill').hidden = !on;
  btn.classList.toggle('on', on); btn.title = on ? 'Stop (P)' : 'Try it (P)'; btn.querySelector('svg').innerHTML = on ? I.stop : I.play;
  scrEl.style.cursor = on ? 'pointer' : '';
  if (ENG) {
    if (on) { syncAll(); riseAt = calm.matches ? 0 : last; }
    else { riseAt = 0; ENG.pointer(0, 0, false); ENG.synced.clear(); syncAll(); }
  }
  if (on && engineState != 'on') toast('Trying it out needs the LVGL engine, which is not running here.');
  renderAll();
}

/* ---------------- left panel ---------------- */
// Rendered thumbnails are kept by their exact script, so unchanged screens never render twice.
let thumbJob = 0;
const THUMBS = new Map();
async function paintThumbs(list) {
  const job = ++thumbJob, todo = [];
  for (const [cv, proj, scr] of list) {
    const big = E.enlarge({...proj, screens: [scr]}, (cv.clientWidth || 200) * Math.max(2, devicePixelRatio) / proj.board.w), b = big.board, script = 'X\n' + E.scriptScreen(big, big.screens[0]) + '\nL\t' + E.sid(scr.id) + '\n', key = b.w + 'x' + b.h + '|' + script, hit = THUMBS.get(key);
    if (hit) { cv.width = b.w; cv.height = b.h; cv.getContext('2d').drawImage(hit, 0, 0); } else todo.push([cv, b, script, key]);
  }
  if (!todo.length) return;
  const th = await thumbEngine();
  if (!th || job != thumbJob) return;
  for (const [cv, b, script, key] of todo) {
    if (th.w != b.w || th.h != b.h) th.init(b.w, b.h);
    await th.ready(script);
    if (job != thumbJob) return;
    th.exec(script);
    cv.width = b.w; cv.height = b.h; th.img = null; th.renderTo(cv.getContext('2d'), 400);
    const keep = document.createElement('canvas'); keep.width = b.w; keep.height = b.h; keep.getContext('2d').drawImage(cv, 0, 0);
    THUMBS.set(key, keep); if (THUMBS.size > 120) THUMBS.delete(THUMBS.keys().next().value);
    await new Promise(r => setTimeout(r, 0));
  }
}
const TPLS = new Map();
function templatePreview(key, b) {
  const k = [key, b.w, b.h, b.round, b.panel, b.look, b.colours].join('|');
  if (!TPLS.has(k)) { const tmp = E.blank(b); const ss = E.addTemplate(tmp, key, b.w, b.h, b.round); TPLS.set(k, [tmp, ss[0]]); }
  return TPLS.get(k);
}
function miniCanvas(host, of) { const b = of || S.p.board, cv = document.createElement('canvas'); if (b.round) cv.className = 'round'; cv.width = b.w; cv.height = b.h; const k = .86 * Math.min((host.clientWidth || 134) / b.w, (host.clientHeight || 84) / b.h); cv.style.width = b.w * k + 'px'; cv.style.height = b.h * k + 'px'; host.replaceChildren(cv); return cv; }
let shown = null;
function head(title, count, btns) { $('#leftHead').innerHTML = `<b>${title}</b>${count != null ? `<span>${count}</span>` : ''}${btns || ''}`; }
function setLeft(t) {
  S.left = t;
  const app = $('#app');
  if (isMob()) { openMob(t); return; }
  if (app.classList.contains('focus')) toggleFocus();
  if (app.classList.contains('lclosed')) togglePanel();
  if (t == 'doctor') DOC = E.doctor(S.p, measure);
  renderLeft(); renderOverlay();
}
function togglePanel() { $('#app').classList.toggle('lclosed'); if (S.lastFit) fit(); renderRail(); renderOverlay(); }
function renderRail() { const open = !$('#app').classList.contains('lclosed'); document.querySelectorAll('#leftTabs button').forEach(b => { const on = open && b.dataset.t == S.left; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
const onEnter = fn => e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); fn(); } };
function useTemplate(k) { const b = S.p.board; mutate(() => { const ss = E.addTemplate(S.p, k, b.w, b.h, b.round); S.p.cur = ss[0].id; S.sel = null; }); toast('Added ' + E.TPL[k].n); closeMob(); }
function renderLeft() {
  renderRail();
  const body = $('#leftBody'), t = S.left;
  if (shown != t) { body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap'); body.scrollTop = 0; shown = t; }
  ({widgets: renderAdd, layers: renderLayers, screens: renderScreens, templates: renderTemplates, doctor: renderDoctor, device: renderDevice})[t](body);
}
// The outline of a shape as a small picture for menus.
const shapeIcon = k => { const l = E.shapeLoops(k), open = E.LINES[k]; return `<svg class="i${open ? ' st' : ''}" viewBox="-60 -60 1120 1120"${open ? ' style="stroke-width:110"' : ''}><path fill-rule="evenodd" d="${l.map(q => 'M' + q.map(Math.round).join(',') + (open ? '' : 'Z')).join('')}"/></svg>`; };
const segHead = (list, on, pick) => { $('#leftHead').innerHTML = `<div class="radio tplseg">${list.map(([v, n]) => `<button data-seg="${v}" class="${v == on ? 'on' : ''}" aria-pressed="${v == on}">${n}</button>`).join('')}</div>`; $('#leftHead').querySelectorAll('[data-seg]').forEach(b => b.onclick = () => pick(b.dataset.seg)); };
const searchBox = (id, q, name) => `<label class="search">${ico(I.search)}<input id="${id}" placeholder="Search" aria-label="${name}" value="${esc(q)}" autocomplete="off"></label>`;
function renderAdd(body) {
  if (S.icons) { renderIcons(body); return; }
  const q = S.q.toLowerCase(), groups = [['basic', 'Basics'], ['ctl', 'Controls'], ['data', 'Data'], ['art', 'Pictures']];
  segHead([['', 'Widgets'], ['1', 'Icons']], '', v => { S.icons = !!v; renderLeft(); });
  const shapes = Object.keys(E.SHAPES).filter(k => k != 'icon' && (!q || ('shape ' + E.SHAPES[k][0]).toLowerCase().includes(q)));
  body.innerHTML = searchBox('wq', S.q, 'Search widgets') +
    (groups.map(([g, n]) => { const more = g == 'art' ? STUDIO_TILES.filter(([, t, , find]) => !q || (t + ' ' + find).toLowerCase().includes(q)) : [], items = Object.entries(E.TYPES).filter(([k, v]) => v.g == g && k != 'shape' && (!q || v.n.toLowerCase().includes(q) || k.includes(q))); return items.length + more.length ? `<div class="grp">${n}</div><div class="tiles">${items.map(([k, v]) => `<div class="tile" draggable="true" data-type="${k}" tabindex="0" role="button" aria-label="Add ${v.n}">${ico(v.i)}${v.n}</div>`).join('')}${more.map(([k, t, i]) => `<div class="tile" data-studio="${k}" tabindex="0" role="button" aria-label="${t}">${ico(i)}${t}</div>`).join('')}</div>` : ''; }).join('') +
    (shapes.length ? `<div class="grp">Shapes</div><div class="tiles small">${shapes.map(k => `<div class="tile" draggable="true" data-type="shape" data-shape="${k}" tabindex="0" role="button" title="${E.SHAPES[k][0]}" aria-label="Add ${E.SHAPES[k][0]}">${shapeIcon(k)}</div>`).join('')}</div>` : '') || `<div class="empty">${ico(I.search)}Nothing found</div>`);
  const wq = $('#wq'); wq.addEventListener('input', () => { S.q = wq.value; const pos = wq.selectionStart; renderLeft(); const n = $('#wq'); n.focus(); n.setSelectionRange(pos, pos); });
  wq.addEventListener('keydown', e => { const first = body.querySelector('.tile'); if (e.key == 'Enter' && S.q && first) first.click(); });
  body.querySelectorAll('[data-studio]').forEach(el => { const go = () => el.dataset.studio == 'draw' ? openStudio() : pickFilm(); el.addEventListener('click', go); el.addEventListener('keydown', onEnter(go)); });
  body.querySelectorAll('.tile:not([data-studio])').forEach(el => {
    const key = el.dataset.shape ? 'shape:' + el.dataset.shape : el.dataset.type, add = () => { if (key == 'animation') { S.icons = true; renderLeft(); } else addWidget(key); };
    el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/epixo', key); e.dataTransfer.effectAllowed = 'copy'; }); el.addEventListener('click', add); el.addEventListener('keydown', onEnter(add));
  });
}

/* ---------------- icons ---------------- */
// Epixo's own icons move, and a large open-source set covers everything else. That set only downloads when it is needed.
const ICON_DIR = 'icons/', STYLES = [['line', 'Line'], ['bold', 'Bold'], ['solid', 'Solid']];
const iconFile = n => asset(ICON_DIR + n + '.json').then(JSON.parse);
const colourNow = () => getComputedStyle($('#leftBody')).getPropertyValue('color').match(/[\d.]+/g).slice(0, 3).map(v => (+v | 0).toString(16).padStart(2, '0')).join('');
function paintIcon(cv, w, t) { const z = cv.width; cv.getContext('2d').putImageData(new ImageData(E.drawMotion({...w, w: z, h: z}, t), z, z), 0, 0); }
// Plays an icon while someone points at it or reaches it with the keyboard.
function playOnHover(el, cv, w, seconds) {
  let on = 0;
  const go = () => { if (on || calm.matches) return; const t0 = performance.now(), id = on = Math.random(); const step = t => { if (on != id || !cv.isConnected) return; paintIcon(cv, w, Math.max(0, t - t0) / 1000 / seconds % 1); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  const stop = () => { if (on) { on = 0; paintIcon(cv, w, 0); } };
  el.addEventListener('pointerenter', go); el.addEventListener('focus', go); el.addEventListener('pointerleave', stop); el.addEventListener('blur', stop);
}
function pickIcon(pick) {
  const w = S.swap && cur().widgets.find(x => x.id == S.swap);
  if (w) { mutate(() => E.setIcon(w, pick)); S.sel = w.id; return; }
  addWidget('icon:' + JSON.stringify(pick));
}
let iconJob = 0;
function renderIcons(body) {
  const job = ++iconJob, q = S.iq.toLowerCase().trim(), still = S.still, ink = '#' + colourNow(), swap = S.swap && cur().widgets.find(x => x.id == S.swap);
  if (S.swap && !swap) S.swap = null;
  if (swap) { head('Change icon', null, `<button class="x" id="swapEnd" title="Done" aria-label="Done">${ico(I.close)}</button>`); $('#swapEnd').onclick = () => { S.swap = null; renderLeft(); }; }
  else segHead([['', 'Widgets'], ['1', 'Icons']], '1', v => { S.icons = !!v; renderLeft(); });
  const own = Object.entries(E.MOTIONS).filter(([k, m]) => !q || (k + ' ' + m[0] + ' ' + m[1]).toLowerCase().includes(q)), groups = [...new Set(own.map(([, m]) => m[1]))];
  const tile = (k, m) => `<div class="tile" draggable="true" data-own="${k}" tabindex="0" role="button" title="${m[0]}" aria-label="Add ${m[0]}"><canvas width="${64}" height="${64}"></canvas></div>`;
  body.innerHTML = searchBox('iq', S.iq, 'Search icons') + `<div class="radio iseg"><button data-still="" class="${still ? '' : 'on'}">Moving</button><button data-still="1" class="${still ? 'on' : ''}">Still</button></div>` +
    groups.map(g => `<div class="grp">${g}</div><div class="tiles small">${own.filter(([, m]) => m[1] == g).map(([k, m]) => tile(k, m)).join('')}</div>`).join('') +
    (still || q ? `<div class="grp more"><span>${still ? 'Library' : 'More icons'}</span><select class="istyle" aria-label="Style">${STYLES.map(([k, n]) => `<option value="${k}"${S.istyle == k ? ' selected' : ''}>${n}</option>`).join('')}</select></div><div class="tiles small" id="glyphs"></div><div id="glyphEnd"></div>` : '');
  const iq = $('#iq'); iq.addEventListener('input', () => { S.iq = iq.value; const pos = iq.selectionStart; renderIcons(body); const n = $('#iq'); n.focus(); n.setSelectionRange(pos, pos); });
  iq.addEventListener('keydown', e => { const first = body.querySelector('.tile'); if (e.key == 'Enter' && S.iq && first) first.click(); });
  body.querySelectorAll('[data-still]').forEach(b => b.onclick = () => { S.still = !!b.dataset.still; renderIcons(body); });
  const wire = (el, pick) => { const go = () => pickIcon(pick); el.addEventListener('click', go); el.addEventListener('keydown', onEnter(go)); el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/epixo', 'icon:' + JSON.stringify(pick)); e.dataTransfer.effectAllowed = 'copy'; }); };
  body.querySelectorAll('[data-own]').forEach(el => {
    const k = el.dataset.own, m = E.MOTIONS[k], cv = el.firstElementChild, w = {motion: k, fg: ink, accent: E.TINT[m[3]]};
    paintIcon(cv, w, 0); if (!still) playOnHover(el, cv, w, m[4]); wire(el, {motion: k, moving: !still});
  });
  const box = $('#glyphs'); if (!box) return;
  body.querySelector('.istyle').onchange = e => { S.istyle = e.target.value; renderIcons(body); };
  Promise.all([iconFile('index'), iconFile(S.istyle)]).then(([names, paths]) => {
    if (job != iconJob || !box.isConnected) return;
    const words = q.split(/\s+/), hits = names.map((n, i) => [n, i]).filter(([n]) => !q || words.every(x => n[0].includes(x) || n[2].includes(x) || n[1].includes(x))).sort((a, b) => q ? b[0][0].startsWith(q) - a[0][0].startsWith(q) : 0);
    let at = 0;
    const more = () => {
      const part = hits.slice(at, at += 120);
      part.forEach(([n, i]) => { const name = n[0].replace(/-/g, ' '), el = h(`<div class="tile" draggable="true" tabindex="0" role="button" title="${name[0].toUpperCase() + name.slice(1)}" aria-label="Add ${name}"><svg class="i" viewBox="0 0 256 256"><path d="${paths[i]}"/></svg></div>`); wire(el, {path: paths[i], glyph: n[0], ...(still ? {} : {motion: 'pulse', moving: true})}); box.append(el); });
      return at < hits.length;
    };
    if (!hits.length) { if (!own.length) box.outerHTML = `<div class="empty">${ico(I.search)}Nothing found</div>`; else body.querySelector('.grp.more').remove(); return; }
    if (more()) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting) && !more()) o.disconnect(); }, {root: body, rootMargin: '400px'}).observe($('#glyphEnd'));
  }).catch(() => { if (box.isConnected) box.outerHTML = '<p class="note">These icons could not be downloaded right now.</p>'; });
}
function renderLayers(body) {
  const ws = [...cur().widgets].reverse(), ids = selIds();
  head('Layers', ws.length);
  body.innerHTML = ws.length ? `<div class="rows">${ws.map(w => `<div class="row${E.tabOf(cur(), w) ? ' in' : ''}${ids.includes(w.id) ? ' sel' : ''}${w.hidden ? ' dim' : ''}" data-id="${w.id}" draggable="true">${ico(E.TYPES[w.type].i)}<span class="nm">${esc(w.name)}</span>
    <button class="rb${w.locked ? ' lit' : ''}" data-a="locked" title="${w.locked ? 'Unlock' : 'Lock'}" aria-label="${w.locked ? 'Unlock' : 'Lock'}">${ico(w.locked ? I.lock : I.unlock)}</button><button class="rb${w.hidden ? ' lit' : ''}" data-a="hidden" title="${w.hidden ? 'Show' : 'Hide'}" aria-label="${w.hidden ? 'Show' : 'Hide'}">${ico(w.hidden ? I.eyeoff : I.eye)}</button></div>`).join('')}</div>`
    : `<div class="empty">${ico(I.layers)}Nothing on this screen yet</div>`;
  const clear = () => body.querySelectorAll('.dt,.db').forEach(x => x.classList.remove('dt', 'db'));
  const above = (r, e) => { const b = r.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; };
  body.querySelectorAll('.row').forEach(r => {
    const w = cur().widgets.find(x => x.id == r.dataset.id); let pressed = false;
    const select = e => { if (adding(e)) toggleSel(w.id); else if (S.sel != w.id || S.more.length) { S.sel = w.id; if (!reveal(w)) renderSel(); } };
    // With a mouse, rows select on press, so a list refresh between press and release cannot swallow the click. Touch keeps tap to select, so scrolling the list does not select.
    r.addEventListener('pointerdown', e => { if (e.pointerType != 'mouse' || e.button || e.target.closest('[data-a], input')) return; pressed = true; select(e); });
    r.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) mutate(() => { w[a.dataset.a] = !w[a.dataset.a]; }); else if (!pressed && !e.target.closest('input')) select(e); pressed = false; });
    r.addEventListener('mouseenter', () => { S.hover = w.id; renderOverlay(); });
    r.addEventListener('mouseleave', () => { S.hover = null; renderOverlay(); });
    r.addEventListener('contextmenu', e => { e.preventDefault(); if (!selIds().includes(w.id)) pick(bunchIds(w)); widgetMenu(e.clientX, e.clientY); });
    r.addEventListener('dblclick', e => { if (e.target.closest('[data-a],input')) return; r.draggable = false; renameIn(r.querySelector('.nm'), w.name, v => { if (v != w.name && v.replace(/[^A-Za-z0-9_]/g, '')) mutate(() => { w.name = E.uniqueWidgetName(cur(), v, w); }); else renderLeft(); }); });
    r.addEventListener('dragstart', e => { e.dataTransfer.setData('text/epixo-layer', w.id); e.dataTransfer.effectAllowed = 'move'; });
    r.addEventListener('dragover', e => { if (![...e.dataTransfer.types].includes('text/epixo-layer')) return; e.preventDefault(); clear(); r.classList.add(above(r, e) ? 'dt' : 'db'); });
    r.addEventListener('drop', e => { const id = e.dataTransfer.getData('text/epixo-layer'), m = cur().widgets.find(x => x.id == id); clear(); if (!m || m == w) return; e.preventDefault(); const up = above(r, e); mutate(() => { const s = cur(), all = E.withPages(s, [m]); if (all.includes(w)) return; const arr = s.widgets = s.widgets.filter(x => !all.includes(x)); arr.splice(arr.indexOf(w) + (up ? 1 : 0), 0, ...all); }); });
    r.addEventListener('dragend', clear);
  });
}
function renderScreens(body) {
  head('Screens', null, `<button class="x" id="addScr" title="New screen" aria-label="New screen">${ico(I.plus)}</button>`);
  body.innerHTML = `<div class="scards">${S.p.screens.map(s => `<div class="scard${s.id == S.p.cur ? ' on' : ''}" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(s.name)}"><div class="mini" data-mini="${s.id}"></div><div class="meta"><b>${esc(s.name)}</b><button class="rb lit" data-a="more" title="More" aria-label="More">${ico(I.more)}</button></div></div>`).join('')}</div>`;
  paintThumbs([...body.querySelectorAll('[data-mini]')].map(m => [miniCanvas(m), S.p, S.p.screens.find(x => x.id == m.dataset.mini)]));
  body.querySelectorAll('.scard').forEach(c => {
    const s = S.p.screens.find(x => x.id == c.dataset.id), go = () => { if (s.id != S.p.cur) { goScreen(s.id); closeMob(); } };
    c.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) { const b = a.getBoundingClientRect(); screenMenu(s, b.left, b.bottom + 4); } else go(); });
    c.addEventListener('keydown', e => { if (e.target == c) onEnter(go)(e); });
    c.addEventListener('contextmenu', e => { e.preventDefault(); screenMenu(s, e.clientX, e.clientY); });
  });
  $('#addScr').onclick = newScreen;
}
function tplHead() {
  $('#leftHead').innerHTML = `<div class="radio tplseg">${[['', 'Templates'], ['1', 'Library']].map(([v, n]) => `<button data-lib="${v}" class="${!!v == !!S.library ? 'on' : ''}" aria-pressed="${!!v == !!S.library}">${n}</button>`).join('')}</div>`;
  $('#leftHead').querySelectorAll('[data-lib]').forEach(b => b.onclick = () => { S.library = !!b.dataset.lib; renderLeft(); });
}
// Parts already fetched, so they draw at once the next time.
const PARTS = new Map(); let partList = null;
async function partOf(id) { if (!PARTS.has(id)) { const p = E.cleanProject(await CAP.library.get(id)); if (!p) throw new Error('unreadable'); PARTS.set(id, p); } return PARTS.get(id); }
function renderLibrary(body) {
  const empty = `<div class="empty">${ico(I.tpl)}<p>Right-click any widgets and choose <b>Save to library</b> to use them again in every project.</p></div>`;
  const draw = () => {
    if (S.left != 'templates' || !S.library) return;
    const groups = new Map(); partList.forEach(p => { const k = p.team || ''; groups.set(k, [...(groups.get(k) || []), p]); });
    body.innerHTML = !partList.length ? empty : [...groups].map(([team, ps]) => `${team || groups.size > 1 ? `<div class="grp">${esc(team || 'Yours')}</div>` : ''}<div class="scards two">${ps.map(p => `<div class="scard" data-part="${esc(p.id)}" tabindex="0" role="button" aria-label="Add ${esc(p.name)}" title="${esc(p.name + (p.team && p.by ? ', by ' + p.by : ''))}"><div class="mini part"></div><div class="meta"><b>${esc(p.name)}</b>${p.can_delete ? `<button class="rb" data-del title="Delete" aria-label="Delete ${esc(p.name)}">${ico(I.trash)}</button>` : ''}</div></div>`).join('')}</div>`).join('');
    const cards = [...body.querySelectorAll('[data-part]')];
    cards.forEach(c => {
      const p = partList.find(x => x.id == c.dataset.part), go = () => usePart(p.id);
      c.addEventListener('click', e => { if (!e.target.closest('[data-del]')) return go(); confirmSheet('Delete ' + esc(p.name) + '?', 'Projects that already use it keep their copy.', 'Delete', async () => { try { await CAP.library.remove(p.id); partList = partList.filter(x => x != p); draw(); } catch (x) { toast('It could not be deleted right now.'); } }); });
      c.addEventListener('keydown', e => { if (e.target == c) onEnter(go)(e); });
    });
    Promise.all(cards.map(async c => { try { const p = await partOf(c.dataset.part), cv = miniCanvas(c.querySelector('.mini'), p.board), host = cv.parentElement, k = Math.min(1, (host.clientWidth - 20) / p.board.w, (host.clientHeight - 16) / p.board.h); cv.style.width = p.board.w * k + 'px'; cv.style.height = p.board.h * k + 'px'; return [cv, p, p.screens[0]]; } catch (e) { return null; } })).then(l => { if (S.left == 'templates' && S.library) paintThumbs(l.filter(Boolean)); });
  };
  if (partList) draw(); else body.innerHTML = '<div class="empty"><span class="dots"><i></i><i></i><i></i></span></div>';
  capsReady.then(() => CAP.library.list()).then(l => { if (JSON.stringify(l) != JSON.stringify(partList)) { partList = l; draw(); } }).catch(() => { if (!partList) body.innerHTML = `<div class="empty">${ico(I.tpl)}<p>Your library could not be read right now.</p></div>`; });
}
async function usePart(id) {
  let part; try { part = await partOf(id); } catch (e) { toast('That part could not be opened.'); return; }
  const ws = E.partWidgets(S.p, part), b = boxOf(ws); addCopies(ws, R((BW() - b.w) / 2) - b.x, R((BH() - b.h) / 2) - b.y, true); closeMob();
}
async function saveToLibrary() {
  const ws = selAll(); if (!ws.length) return;
  const m = modal(`<div class="sheet sm"><form><div class="sheet-h"><div class="grow"><h2>Save to library</h2></div>${xBtn}</div><div class="sheet-b stack"><label class="f col"><span class="lbl">Name</span><input class="fld" name="name" required maxlength="60" autocomplete="off" value="${esc(ws.length == 1 ? ws[0].name : '')}"></label><label class="f col" hidden><span class="lbl">Where</span><select class="fld" name="team"></select></label></div><div class="sheet-f"><span class="status" role="status"></span><button class="primary">Save</button></div></form></div>`);
  const f = m.el.querySelector('form'), st = m.el.querySelector('.status'); f.name.focus(); f.name.select();
  await capsReady;
  CAP.library.teams().then(ts => { if (ts.length) { f.team.innerHTML = '<option value="">Your library</option>' + ts.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join(''); f.team.closest('label').hidden = false; } }).catch(() => {});
  f.onsubmit = async e => {
    e.preventDefault(); const go = f.querySelector('.primary'), name = f.name.value.trim(); if (!name) return;
    const part = E.makePart(S.p, ws, name), json = JSON.stringify(part);
    if (json.length > E.PART_LIMIT) { st.textContent = 'That is too big for the library. Try fewer widgets or smaller pictures.'; return; }
    go.disabled = true;
    try { await CAP.library.add({name, team: f.team.value || null, part: json, w: part.board.w, h: part.board.h}); partList = null; S.library = true; m.close(); setLeft('templates'); toast('Saved to ' + (f.team.value ? f.team.selectedOptions[0].text : 'your library')); }
    catch (x) { go.disabled = false; st.textContent = x && x.status ? x.message : 'It could not be saved right now.'; }
  };
}
function renderTemplates(body) {
  tplHead();
  if (S.library) { renderLibrary(body); return; }
  body.innerHTML = `<div class="scards two">${Object.entries(E.TPL).map(([k, v]) => `<div class="scard" data-k="${k}" tabindex="0" role="button" title="${v.d}"><div class="mini" data-tmini="${k}"></div><div class="meta"><b>${v.n}</b></div></div>`).join('')}</div>`;
  paintThumbs([...body.querySelectorAll('[data-tmini]')].map(m => { const [tmp, scr] = templatePreview(m.dataset.tmini, S.p.board); return [miniCanvas(m), tmp, scr]; }));
  body.querySelectorAll('[data-k]').forEach(c => { const go = () => useTemplate(c.dataset.k); c.addEventListener('click', go); c.addEventListener('keydown', onEnter(go)); });
}

/* ---------------- right panel ---------------- */
const FLD = {text:['Text','text'],options:['Options','area'],data:['Values','text'],fg:['Text','color'],bg:['Fill','color'],accent:['Accent','color'],borderColor:['Border','color'],
  face:['Font','face'],font:['Size','font'],align:['Align','align'],valign:['Position','valign'],radius:['Corners','range',0,240],thick:['Thickness','range',1,80],border:['Border size','range',0,12],
  page:['Tab','pick'],value:['Value','num'],min:['Minimum','num'],max:['Maximum','num'],checked:['On','toggle'],showValue:['Show value','toggle'],shadow:['Shadow','toggle'],icon:['Symbol','icon'],
  shape:['Shape','shape'],glyph:['Icon','glyph'],film:['Frames','film'],motion:['Motion','motion'],speed:['Speed','speed'],frames:['Smoothness','smooth'],loops:['Repeat','loops'],times:['Speed','fps'],colors:['Colours','colors'],pixel:['Sharp pixels','toggle'],turn:['Turn','range',0,359],flip:['Flip','toggle'],
  oneLine:['One line','toggle'],password:['Password','toggle'],picture:['Picture','picture'],opacity:['Opacity','range',0,100]};
// What a widget says comes first in the inspector, how it looks second.
const CONTENT = ['page', 'shape', 'glyph', 'film', 'motion', 'speed', 'times', 'frames', 'loops', 'text', 'options', 'data', 'value', 'min', 'max', 'checked', 'icon', 'picture', 'oneLine', 'password', 'showValue'];
// Field names that read better for a particular widget.
const LBL = {textarea: {text: 'Hint'}, roller: {value: 'Selected', accent: 'Highlight'}, tabs: {options: 'Tabs', value: 'Open tab', valign: 'Bar', thick: 'Bar height', accent: 'Active'}, table: {options: 'Rows', borderColor: 'Lines'}, keyboard: {bg: 'Background', accent: 'Keys', fg: 'Letters'}, icon: {fg: 'Colour'}, animation: {fg: 'Colour'}, shape: {borderColor: 'Outline', border: 'Outline size'}, slider: {bg: 'Track'}, arc: {bg: 'Track'}, bar: {bg: 'Track'}, spinner: {bg: 'Track'}, switch: {bg: 'Off'}};
const TF = {label:['text','fg','face','font','align','valign','bg','radius'],button:['text','bg','fg','face','font','radius'],switch:['checked','accent','bg'],slider:['value','min','max','accent','bg'],
  arc:['value','min','max','thick','showValue','accent','bg','fg','face','font'],bar:['value','min','max','accent','bg','radius'],checkbox:['text','checked','accent','fg','face','font'],
  panel:['bg','radius','shadow','border','borderColor'],icon:['icon','fg'],dropdown:['options','bg','fg','face','font','radius'],chart:['data','accent','bg','radius'],spinner:['accent','bg','thick'],led:['checked','accent'],
  tabs:['options','value','valign','thick','bg','fg','accent','face','font'],table:['options','bg','fg','borderColor','face','font','radius'],
  image:['picture','colors','pixel'],shape:['shape','bg','border','borderColor','turn'],animation:['fg'],roller:['options','value','face','font','fg','bg','accent','radius'],textarea:['text','oneLine','password','face','font','fg','bg','accent','radius'],keyboard:['face','font','fg','accent','bg','radius']};
// The settings that make sense for this shape, icon or animation.
function fieldsOf(w) {
  if (w.type == 'shape' && w.shape == 'icon') return ['glyph', 'motion', 'bg', ...(w.path ? ['border', 'borderColor', 'turn'] : ['borderColor'])];
  if (w.type == 'shape') return ['shape', 'bg', ...(E.LINES[w.shape] ? ['thick', ...(w.shape == 'line' ? ['flip'] : [])] : ['border', 'borderColor']), 'turn'];
  if (w.type == 'animation') return w.image ? ['film', 'times', 'loops', 'colors', 'pixel'] : ['glyph', 'motion', 'speed', 'frames', 'loops', 'fg', ...(w.path ? [] : ['accent'])];
  return TF[w.type];
}
const EVERY = {0: 'Forever', 1: 'Once', 2: 'Twice', 3: '3 times', 5: '5 times', 10: '10 times'}, FEWER = {0: 'All', 256: '256', 16: '16', 4: '4', 2: '2'};
const roundOf = w => E.stepTimes(w.times, w.frames || 1).reduce((a, b) => a + b, 0) / 1000;
const sizeNote = w => { const f = w.type == 'animation' ? E.framesOf(w) : E.pictureOf(w); return !f ? '' : f.error ? esc(f.error) : `${Math.ceil(w.type == 'animation' ? E.moviesKB(f) : E.picBytes(f).length / 1024)} KB on your board`; };
function colorF(k, v, none) { const empty = !v || v == 'transparent'; return `<div class="color"><button class="swatch${empty ? ' none' : ''}" style="${empty ? '' : 'background:' + v}" data-sw="${k}"${none ? ' data-none' : ''} aria-label="Choose a colour"></button><input class="fld" data-k="${k}" data-hex value="${empty ? 'None' : esc(v).toUpperCase()}" aria-label="Colour code" spellcheck="false"></div>`; }
const SEG = {align: [['left', 'tl', 'Left'], ['center', 'tc', 'Centre'], ['right', 'tr', 'Right']], valign: [['top', 'vt', 'Top'], ['center', 'vm', 'Middle'], ['bottom', 'vb', 'Bottom']]};
const faceName = k => k ? (E.faceInfo(k) || {n: 'Montserrat'}).n : 'Montserrat';
const faceBtn = k => `<button class="fld pick" data-face="${k}" aria-label="Font" aria-haspopup="listbox">${esc(faceName(k))}</button>`;
// Draws a font's name with the font itself, exactly as the board will show it.
async function drawFace(cv, key) {
  const own = (E.faceInfo(key) || {}).sizes, size = own ? own.reduce((a, b) => Math.abs(b - 36) < Math.abs(a - 36) ? b : a) : 36;
  const bytes = await EpixoEngine.font(ENGINE, key + '_' + size); if (!bytes || !cv.isConnected) return;
  const f = E.readFont(bytes), text = faceName(key), gs = [...text].map(c => f.glyph(c.charCodeAt(0))), wide = Math.ceil(gs.reduce((n, g) => n + (g ? g.adv / 16 : 0), 0)) + 4, high = f.lineHeight;
  const c = cv.getContext('2d'); cv.width = wide; cv.height = high; cv.style.width = wide * 18 / size + 'px'; cv.style.height = high * 18 / size + 'px';
  const ink = getComputedStyle(cv).color.match(/[\d.]+/g).map(Number), img = c.createImageData(wide, high); let x = 2;
  for (const g of gs) {
    if (!g) continue;
    for (let i = 0; i < g.w * g.h; i++) {
      const px = R(x) + g.x + i % g.w, py = high - f.baseLine - g.y - g.h + Math.floor(i / g.w), a = (f.bitmap[g.at + (i >> 1)] >> (i & 1 ? 0 : 4)) & 15, o = (py * wide + px) * 4;
      if (a && px >= 0 && px < wide && py >= 0 && py < high) { img.data[o] = ink[0]; img.data[o + 1] = ink[1]; img.data[o + 2] = ink[2]; img.data[o + 3] = a * 17; }
    }
    x += g.adv / 16;
  }
  c.putImageData(img, 0, 0); cv.hidden = false; cv.nextElementSibling.hidden = true;
}
function facePop(anchor, value, pick) {
  const cap = t => t[0].toUpperCase() + t.slice(1), row = (k, d) => `<button role="option" data-f="${k}" aria-selected="${k == value}" aria-label="${esc(faceName(k))}">${k ? '<canvas hidden></canvas>' : ''}<b${k ? '' : ' class="mont"'}>${esc(faceName(k))}</b><small>${d}</small>${k == value ? ico(I.ok) : ''}</button>`;
  const el = h(`<div class="menu faces" role="listbox" aria-label="Font" tabindex="-1"><div class="mine"></div><label class="addf" tabindex="0">${ico(I.plus)}<b>Add your font</b><small>TTF, OTF or WOFF</small><input type="file" accept=".ttf,.otf,.woff,font/ttf,font/otf,font/woff" hidden></label><hr>${row('', 'Built into LVGL')}${Object.entries(E.FACES).map(([k, f]) => row(k, cap(f.d))).join('')}</div>`);
  const b = anchor.getBoundingClientRect(), close = popup(el, b.right - 280, b.bottom + 6); let all = [...el.querySelectorAll('[data-f]')];
  all.forEach(x => { x.onclick = () => { close(); pick(x.dataset.f); }; if (x.dataset.f) drawFace(x.querySelector('canvas'), x.dataset.f); });
  el.onkeydown = e => { const n = {ArrowDown: 1, ArrowUp: -1}[e.key]; if (n) { e.preventDefault(); all[clamp(all.indexOf(document.activeElement) + n, 0, all.length - 1)].focus(); } };
  const on = all.find(x => x.dataset.f == value); if (on) { on.scrollIntoView({block: 'nearest'}); on.focus({preventScroll: true}); }
  const add = el.querySelector('.addf'), file = add.querySelector('input');
  add.onkeydown = e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); file.click(); } };
  file.onchange = async () => { const f = file.files[0]; if (!f) return; close(); try { const id = await addOwnFont(f); if (id) { pick(id); toast('Font added'); } } catch (e) { toast(e.message || 'That font could not be opened.'); } };
  ownFontList().then(async list => {
    const files = await OWNDB.all();
    if (!el.isConnected || !list.length) return;
    const box = el.querySelector('.mine');
    box.innerHTML = list.map(f => `<div class="own"><button role="option" data-f="${f.id}" aria-selected="${f.id == value}" aria-label="${esc(f.n)}"><canvas hidden></canvas><b>${esc(f.n)}</b><small>Your font</small>${f.id == value ? ico(I.ok) : ''}</button>${f.file ? `<button class="x" data-rm="${f.id}" title="Remove" aria-label="Remove ${esc(f.n)}">${ico(I.trash)}</button>` : ''}</div>`).join('');
    box.querySelectorAll('[data-f]').forEach(x => { x.onclick = async () => { close(); try { await useOwnFont(x.dataset.f); pick(x.dataset.f); } catch (e) { toast('That font could not be opened.'); } }; const f = files.find(y => y.id == x.dataset.f); if (f) ownFamily(f).then(n => { x.querySelector('b').style.cssText = `font:18px "${n}"`; }, () => {}); else drawFace(x.querySelector('canvas'), x.dataset.f); });
    box.querySelectorAll('[data-rm]').forEach(x => x.onclick = async () => { close(); await OWNDB.del(x.dataset.rm); if (S.p.fonts && S.p.fonts[x.dataset.rm]) mutate(() => { S.p.fonts = Object.fromEntries(Object.entries(S.p.fonts).filter(([k]) => k != x.dataset.rm)); E.snapOwn(S.p); }); toast('Font removed'); });
    all = [...el.querySelectorAll('[data-f]')]; if (value.startsWith('own_')) (all.find(x => x.dataset.f == value) || all[0]).focus();
  });
}

/* ---------------- your own fonts ---------------- */
// Font files stay in this browser. A project only carries the letters, drawn at the sizes it uses.
const OWNDB = (() => {
  const mem = new Map();
  const run = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('epixo-fonts', 1); o.onupgradeneeded = () => o.result.createObjectStore('fonts', {keyPath: 'id'}); o.onerror = () => no(o.error); o.onsuccess = () => { const db = o.result, t = db.transaction('fonts', mode), r = fn(t.objectStore('fonts')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
  return {
    all: () => run('readonly', s => s.getAll()).catch(() => []).then(l => [...l, ...[...mem.values()].filter(f => !l.some(x => x.id == f.id))]),
    get: id => run('readonly', s => s.get(id)).catch(() => null).then(f => f || mem.get(id)),
    put: f => run('readwrite', s => s.put(f)).catch(() => mem.set(f.id, f)),
    del: id => { mem.delete(id); return run('readwrite', s => s.delete(id)).catch(() => {}); }
  };
})();
async function ownFontList() {
  const files = await OWNDB.all(), here = Object.entries(S.p.fonts || {}).map(([id, f]) => ({id, n: f.n}));
  return [...files.map(f => ({id: f.id, n: f.n, file: true})), ...here.filter(f => !files.some(x => x.id == f.id))];
}
const ownFaces = new Map();
function ownFamily(f) {
  if (!ownFaces.has(f.id)) ownFaces.set(f.id, (async () => { const face = new FontFace(f.id, f.bytes); await face.load(); document.fonts.add(face); return f.id; })());
  return ownFaces.get(f.id);
}
// Draws every letter at one size, the way it will look on the device: 16 shades, no hinting.
function drawFont(family, size) {
  const c = document.createElement('canvas'), z = size * 4; c.width = c.height = z;
  const g = c.getContext('2d', {willReadFrequently: true}), at = size, base = size * 2.5 | 0;
  g.textRendering = 'geometricPrecision';
  return E.packFont(E.CHARS.map(code => {
    const ch = String.fromCharCode(code), wide = fall => { g.font = `${size}px "${family}", ${fall}`; return g.measureText(ch).width; }, adv = wide('monospace');
    if (adv != wide('serif')) return null;
    g.clearRect(0, 0, z, z); g.fillText(ch, at, base);
    const d = g.getImageData(0, 0, z, z).data, q = i => (d[i * 4 + 3] * 15 + 127) / 255 | 0; let x0 = z, y0 = z, x1 = -1, y1 = -1;
    for (let y = 0; y < z; y++) for (let x = 0; x < z; x++) if (q(y * z + x)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; }
    const w = Math.max(0, x1 - x0 + 1), h = Math.max(0, y1 - y0 + 1), px = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.push(q((y0 + y) * z + x0 + x));
    return {adv: R(adv * 16), x: w ? x0 - at : 0, y: h ? base - 1 - y1 : 0, w, h, px};
  }));
}
function drawKern(family) {
  const g = document.createElement('canvas').getContext('2d'); g.textRendering = 'geometricPrecision'; g.font = `1000px "${family}"`; g.fontKerning = 'normal';
  if ('letterSpacing' in g) g.letterSpacing = '0.01px'; // keeps "fi" two letters
  const ch = E.CHARS.map(c => String.fromCharCode(c)), w = ch.map(c => g.measureText(c).width);
  return E.packKern(ch.map((a, i) => ch.map((b, k) => { const d = R(g.measureText(a + b).width - w[i] - w[k]); return Math.abs(d) < 4 ? 0 : clamp(d, -500, 500); })));
}
// Sizes used by text in this project. With a font named, only text that uses it.
const sizesUsed = id => [...new Set(S.p.screens.flatMap(s => s.widgets.filter(w => w.font && w.type != 'icon' && (!id || w.face == id)).map(w => w.font)))];
const OWN_LIMIT = 400000, fontsLength = fonts => JSON.stringify(fonts || {}).length;
async function useOwnFont(id, file) {
  const f = file || await OWNDB.get(id), had = (S.p.fonts || {})[id];
  if (!f) { if (had) return; throw new Error('missing'); }
  const family = await ownFamily(f), sizes = {...(had && had.sizes)};
  for (const z of [...new Set([36, ...sizesUsed()])]) if (!sizes[z]) sizes[z] = drawFont(family, z);
  const kern = had ? had.kern : drawKern(family), test = E.cleanFonts({[id]: {n: f.n, ext: f.ext, kern, sizes}});
  if (!test) throw new Error('This font has no English letters that fit a small screen.');
  if (!had && Object.keys(S.p.fonts || {}).length >= 6) throw new Error('A project can have up to 6 fonts of your own.');
  if (fontsLength({...S.p.fonts, ...test}) > OWN_LIMIT) throw new Error('This project has too many font sizes. Use fewer sizes, or remove a font.');
  S.p.fonts = {...S.p.fonts, ...test}; E.useOwnFonts(S.p);
}
async function addOwnFont(file) {
  if (file.size > 5e6) throw new Error('Choose a font under 5 MB.');
  const bytes = await file.arrayBuffer(), u = new Uint8Array(bytes), tag = String.fromCharCode(...u.subarray(0, 4)), ext = {'\0\x01\0\0': 'ttf', true: 'ttf', OTTO: 'otf', wOFF: 'woff'}[tag];
  if (!ext) throw new Error('Choose a TTF, OTF or WOFF font.');
  const id = 'own_' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');
  const f = {id, n: file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').replace(/\s*(Regular|wght|VariableFont)\b/gi, '').trim().slice(0, 40) || 'My font', ext, bytes};
  try { await ownFamily(f); } catch (e) { ownFaces.delete(id); throw new Error('That font could not be opened.'); }
  await useOwnFont(id, f); await OWNDB.put(f); return id;
}
// After a size changes: draw the sizes that are missing, and drop the ones nothing uses any more.
let ownBusy = false;
async function ownSizes() {
  const P = S.p; if (!P.fonts || ownBusy) return; ownBusy = true;
  try {
    const next = {}; let changed = false, stuck = false;
    for (const [id, f] of Object.entries(P.fonts)) {
      const used = sizesUsed(id), need = used.filter(z => !f.sizes[z]), extra = Object.keys(f.sizes).filter(z => !used.includes(+z));
      if (!need.length && (!extra.length || (!used.length && P.face == id))) { next[id] = f; continue; }
      const file = await OWNDB.get(id); if (!file) { next[id] = f; stuck = stuck || need.length > 0; continue; }
      changed = true; if (!used.length && P.face != id) continue;
      const family = await ownFamily(file), sizes = {}; for (const z of used) sizes[z] = f.sizes[z] || drawFont(family, z);
      next[id] = {...f, sizes: used.length ? sizes : f.sizes};
      if (fontsLength(next) > OWN_LIMIT) { next[id] = f; stuck = true; }
    }
    if (S.p != P) return;
    if (changed) { if (Object.keys(next).length) P.fonts = next; else delete P.fonts; E.useOwnFonts(P); }
    if (stuck && E.snapOwn(P)) { changed = true; toast('Used the nearest size this font has in the project.'); }
    if (changed) { if (ENG) { ENG.synced.clear(); syncAll(); } save(); renderAll(); }
  } finally { ownBusy = false; }
}
function setFont(k) { mutate(() => E.setFace(S.p, k)); }
function fieldHTML(w, k) {
  const [lab0, kind, a, b] = FLD[k], lab = (w.shape == 'icon' && {bg: 'Colour', borderColor: w.path ? 'Outline' : 'Accent'}[k]) || (LBL[w.type] && LBL[w.type][k]) || lab0, v = k == 'opacity' && w[k] == null ? 100 : w[k]; let ctl = '';
  if (kind == 'picture') {
    const pic = E.pictureOf(w), ok = pic && !pic.error;
    return `<div class="picf">${ok ? `<img src="${esc(w.image.src)}" alt="">` : `<span class="ph">${ico(I.image)}</span>`}<div><div class="two"><label class="btn2">${w.image ? 'Replace' : 'Choose a picture'}<input type="file" accept="image/*" data-pic hidden></label><button class="btn2" data-draw>${w.image ? 'Edit' : 'Draw'}</button></div>${ok ? `<small>${pic.w} × ${pic.h} · ${Math.ceil(E.picBytes(pic).length / 1024)} KB</small>` : pic && pic.error ? `<small>${esc(pic.error)}</small>` : ''}</div></div>`;
  }
  if (kind == 'glyph') { const n = w.path ? (w.glyph || 'Icon').replace(/-/g, ' ') : (E.MOTIONS[w.motion] || ['Icon'])[0]; return `<div class="picf"><canvas class="ph" data-look width="96" height="96"></canvas><div><button class="btn2" data-swap>Change</button><small data-size>${esc(n[0].toUpperCase() + n.slice(1))}${w.type == 'animation' ? ', ' + sizeNote(w) : ''}</small></div></div>`; }
  if (kind == 'film') return `<div class="picf"><canvas class="ph" data-look width="96" height="96"></canvas><div><button class="btn2" data-draw>Edit</button><small data-size>${w.frames} frames, ${sizeNote(w)}</small></div></div>`;
  const pickOf = list => `<select class="fld" data-k="${k}" aria-label="${lab}">${Object.entries(v == null || v in list ? list : {...list, [v]: v}).map(([x, n]) => `<option value="${x}"${x == (v || 0) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  const slide = (min, max, step, val, unit) => `<div class="rangef"><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-own-range="${k}" style="--p:${(val - min) / (max - min) * 100}%" aria-label="${lab}"><span>${val}${unit}</span></div>`;
  if (kind == 'shape') return `<div class="iconpick">${Object.keys(E.SHAPES).filter(n => n != 'icon').map(n => `<button data-set="shape" data-v="${n}" class="${v == n ? 'on' : ''}" title="${E.SHAPES[n][0]}" aria-label="${E.SHAPES[n][0]}">${shapeIcon(n)}</button>`).join('')}</div>`;
  if (kind == 'icon') return `<div class="iconpick">${Object.keys(E.ICONS).map(n => `<button data-set="icon" data-v="${n}" class="${v == n ? 'on' : ''}" title="${n[0].toUpperCase() + n.slice(1)}" aria-label="${n}"><svg class="i st" viewBox="0 0 24 24">${E.ICONS[n][0]}</svg></button>`).join('')}</div>`;
  if (kind == 'area') return `<div class="f col"><span class="lbl">${lab}</span><textarea class="fld" data-k="${k}" rows="3" aria-label="${lab}">${esc(v)}</textarea></div>`;
  const names = k == 'page' ? E.tabNames(E.tabOf(cur(), w).tabs) : k == 'value' && (w.type == 'tabs' || w.type == 'roller') ? String(w.options).split('\n').slice(0, w.type == 'tabs' ? 12 : 200) : null;
  if (names) ctl = `<select class="fld" data-k="${k}" aria-label="${lab}">${names.map((n, i) => `<option value="${i}"${i == clamp(+v || 0, 0, names.length - 1) ? ' selected' : ''}>${esc(n.trim()) || i + 1}</option>`).join('')}</select>`;
  else if (kind == 'motion') ctl = w.path ? `<select class="fld" data-motion aria-label="${lab}"><option value="">None</option>${Object.entries(E.EFFECTS).map(([x, e]) => `<option value="${x}"${w.type == 'animation' && v == x ? ' selected' : ''}>${e[0]}</option>`).join('')}</select>` : `<button class="toggle${w.type == 'animation' ? ' on' : ''}" data-motion role="switch" aria-checked="${w.type == 'animation'}" aria-label="Moving"></button>`;
  else if (kind == 'speed') ctl = slide(.4, 6, .1, Math.round(roundOf(w) * 10) / 10, ' s');
  else if (kind == 'fps') ctl = slide(1, 60, 1, R((w.frames || 1) / roundOf(w)), ' fps');
  else if (kind == 'smooth') ctl = `<select class="fld" data-k="frames" aria-label="${lab}">${Object.entries({...(Object.values(E.SMOOTH).some(n => n == v) ? {} : {[v]: v + ' frames'}), [E.SMOOTH.low]: 'Light', [E.SMOOTH.medium]: 'Smooth', [E.SMOOTH.high]: 'Silky'}).sort((a, b) => a[0] - b[0]).map(([x, n]) => `<option value="${x}"${x == v ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  else if (kind == 'loops') ctl = pickOf(EVERY);
  else if (kind == 'colors') ctl = pickOf(FEWER);
  else if (kind == 'text') ctl = `<input class="fld" data-k="${k}" value="${esc(v)}" aria-label="${lab}">`;
  else if (kind == 'color') ctl = colorF(k, v, (w.type == 'label' || w.type == 'tabs') && k == 'bg');
  else if (kind == 'num') ctl = `<input class="fld" type="number" data-k="${k}" value="${v}" aria-label="${lab}">`;
  else if (kind == 'range') { const mx = k == 'radius' ? Math.max(4, R(Math.min(w.w, w.h) / 2), v || 0) : b; ctl = `<div class="rangef"><input type="range" min="${a}" max="${mx}" data-k="${k}" value="${v || 0}" style="--p:${((v || 0) - a) / (mx - a) * 100}%" aria-label="${lab}"><span>${v || 0}</span></div>`; }
  else if (kind == 'toggle') ctl = `<button class="toggle${v ? ' on' : ''}" data-tg="${k}" role="switch" aria-checked="${!!v}" aria-label="${lab}"></button>`;
  else if (kind == 'face') ctl = faceBtn(E.faceOf(w));
  else if (kind == 'font') ctl = `<select class="fld" data-k="${k}" aria-label="Text size">${E.sizesOf(E.faceOf(w)).map(f => `<option value="${f}"${f == v ? ' selected' : ''}>${f} px</option>`).join('')}</select>`;
  else ctl = `<div class="radio">${SEG[k].filter(x => w.type != 'tabs' || x[0] != 'center').map(([x, i, n]) => `<button data-set="${k}" data-v="${x}" class="${(v || SEG[k][0][0]) == x ? 'on' : ''}" title="${n}" aria-label="${n}">${ico(I[i])}</button>`).join('')}</div>`;
  return `<div class="frow"><span class="lbl">${lab}</span>${ctl}</div>`;
}
// One undo step per edit: the state before typing or dragging is kept, and only stored once something changes.
let before = null;
const rb = $('#rightBody');
rb.addEventListener('focusin', () => { before = snap(); });
rb.addEventListener('input', () => { if (before) { push(before); before = null; } }, true);
rb.addEventListener('change', () => { setTimeout(() => { if (rb.contains(document.activeElement)) before = snap(); }, 0); }, true);
const ALIGN = [['l', 'al', 'Align left'], ['c', 'ac', 'Align centre'], ['r', 'ar', 'Align right'], ['t', 'at', 'Align top'], ['m', 'am', 'Align middle'], ['b', 'ab', 'Align bottom']];
const alignsHTML = many => `<div class="aligns">${ALIGN.map(([k, i, n]) => `<button data-align="${k}" title="${n}" aria-label="${n}">${ico(I[i])}</button>`).join('')}${many > 2 ? `<button data-spread="x" title="Space out sideways" aria-label="Space out sideways">${ico(I.spreadx)}</button><button data-spread="y" title="Space out up and down" aria-label="Space out up and down">${ico(I.spready)}</button>` : ''}</div>`;
// The moving picture in the inspector, drawn from the same frames the board gets.
function playLook(cv, w) {
  const f = w.type == 'animation' ? E.goodFrames(w) : null, one = f || E.goodPicture(w); if (!one) return;
  cv.style.background = cur().bg; cv.width = one.w; cv.height = one.h; const c = cv.getContext('2d'), show = p => c.putImageData(new ImageData(new Uint8ClampedArray(E.picPixels(p)), p.w, p.h), 0, 0);
  if (!f) { show(one); return; }
  let i = 0; const next = () => { if (!cv.isConnected) return; const g = E.goodFrames(w); if (!g || g.w != cv.width || g.h != cv.height) return; i %= g.order.length; show(g.pics[g.order[i]]); const ms = g.ms[i++]; if (!calm.matches) setTimeout(next, Math.max(16, ms)); }; next();
}
function renderInspector() {
  const ws = selWs(), w = ws[0];
  before = null;
  const all = S.mode == 'preview' && engineState == 'on' ? E.liveValues(S.p) : [];
  if (all.length) { renderLive(all); return; }
  if (!w) { renderScreenInfo(); return; }
  const many = ws.length > 1, t = E.TYPES[w.type], targets = S.p.screens.filter(s => s.id != S.p.cur);
  const fields = many ? fieldsOf(w).filter(k => !CONTENT.includes(k) && ws.every(x => fieldsOf(x).includes(k))) : [...(E.tabOf(cur(), w) ? ['page'] : []), ...fieldsOf(w)], content = fields.filter(k => CONTENT.includes(k)), style = fields.filter(k => !CONTENT.includes(k)).concat('opacity');
  const locked = ws.every(x => x.locked);
  rb.innerHTML = `<div class="insp-h">${ico(many ? I.all : t.i)}${many ? `<b>${ws.length} selected</b>` : `<input id="wName" value="${esc(w.name)}" aria-label="Name" title="${t.n}, ${t.lv} in LVGL" spellcheck="false">`}
    <button class="x${locked ? ' lit' : ''}" id="lockW" title="${locked ? 'Unlock' : 'Lock'}" aria-label="${locked ? 'Unlock' : 'Lock'}">${ico(locked ? I.lock : I.unlock)}</button><button class="x" id="moreW" title="More" aria-label="More">${ico(I.more)}</button></div>
  <div class="sec">${many ? '' : `<div class="g2">${['x', 'y', 'w', 'h'].map(k => `<div class="num"><span class="scrub" data-scrub="${k}">${k.toUpperCase()}</span><input class="fld" type="number" data-k="${k}" value="${w[k]}" aria-label="${{x: 'Left', y: 'Top', w: 'Width', h: 'Height'}[k]}"></div>`).join('')}</div>`}${alignsHTML(ws.length)}</div>
  ${content.length ? `<div class="sec">${content.map(k => fieldHTML(w, k)).join('')}</div>` : ''}
  <div class="sec"><h4>Style</h4>${style.map(k => fieldHTML(w, k)).join('')}</div>
  ${!many && E.ACTION_EVENT[w.type] ? `<div class="sec"><h4>${E.TAPPABLE[w.type] ? 'On tap' : 'On change'}</h4>${E.TAPPABLE[w.type] ? `<div class="frow"><span class="lbl">Go to</span><select class="fld" id="tapTo" aria-label="Go to"><option value="">Nothing</option>${targets.map(s => `<option value="${s.id}"${w.onTap && w.onTap.to == s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
    ${w.onTap ? `<div class="frow"><span class="lbl">Transition</span><select class="fld" id="tapAnim" aria-label="Transition">${E.ANIMS.map(a => `<option value="${a[0]}"${w.onTap.anim == a[0] ? ' selected' : ''}>${a[1]}</option>`).join('')}</select></div>` : ''}` : ''}
    <div class="frow"><span class="lbl">Run code</span><input class="fld mono" id="wAct" value="${esc(w.action || '')}" placeholder="lights_on" title="Name a function to write in your own firmware" aria-label="Run code" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="32"></div><p class="note" id="actNote">${actNote(w.action)}</p></div>` : ''}
  ${!many && E.LIVE[w.type] ? `<div class="sec"><h4>Live data</h4><div class="frow"><span class="lbl">Reading</span><input class="fld mono" id="wLive" list="liveNames" value="${esc(w.live || '')}" placeholder="temperature" title="Name the sensor reading this shows" aria-label="Reading" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="32"><datalist id="liveNames">${E.liveValues(S.p).map(l => `<option value="${l.name}">`).join('')}</datalist></div><p class="note" id="liveNote">${liveNote(w, w.live)}</p></div>` : ''}`;
  const hold = E.holdPages(cur()), live = () => { hold(); redraw(ws); renderOverlay(); liveSync(); queueCode(); };
  const set = (k, v) => ws.forEach(x => { x[k] = v; });
  const size = (k, v) => { if (E.SQUARE[w.type] && (k == 'w' || k == 'h')) w.w = w.h = v; else w[k] = v; };
  rb.querySelectorAll('[data-k]:not([data-hex])').forEach(inp => {
    const k = inp.dataset.k;
    inp.addEventListener('input', () => {
      let v = inp.value; if (inp.type == 'number' || inp.type == 'range' || inp.tagName == 'SELECT') v = +v || 0;
      if (k == 'frames') { const sec = roundOf(w); w.frames = v; w.times = String(R(sec * 1000 / v)); }
      else if ('xywh'.includes(k)) size(k, k == 'w' || k == 'h' ? Math.max(4, v) : v); else set(k, v);
      if (inp.type == 'range') { inp.nextElementSibling.textContent = v; inp.style.setProperty('--p', (v - inp.min) / (inp.max - inp.min) * 100 + '%'); }
      live();
    });
    inp.addEventListener('change', () => { if (k == 'font') ownSizes(); if (inp.tagName == 'SELECT' && k != 'font') { save(); if (k != 'page' || !reveal(w)) renderAll(); return; } save(); if (k == 'options') renderInspector(); if (S.left == 'layers' || S.left == 'screens') renderLeft(); refreshDoc(); });
  });
  const fb = rb.querySelector('[data-face]'); if (fb) fb.onclick = () => facePop(fb, fb.dataset.face, k => mutate(() => ws.forEach(x => E.setWidgetFace(x, k))));
  bindColor(rb, (k, v) => { set(k, v); live(); }, () => { save(); renderInspector(); refreshDoc(); });
  rb.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => mutate(() => set(b.dataset.tg, !w[b.dataset.tg])));
  rb.querySelectorAll('[data-set]').forEach(b => b.onclick = () => mutate(() => set(b.dataset.set, b.dataset.v)));
  rb.querySelectorAll('[data-align]').forEach(b => b.onclick = () => mutate(() => E.alignWidgets(ws, b.dataset.align, S.p.board)));
  rb.querySelectorAll('[data-spread]').forEach(b => b.onclick = () => mutate(() => E.spreadWidgets(ws, b.dataset.spread)));
  $('#lockW').onclick = () => mutate(() => set('locked', !locked));
  $('#moreW').onclick = e => { const b = e.currentTarget.getBoundingClientRect(); widgetMenu(b.right - 210, b.bottom + 4); };
  const wn = $('#wName'); if (wn) wn.addEventListener('change', () => { if (wn.value.replace(/[^A-Za-z0-9_]/g, '')) w.name = E.uniqueWidgetName(cur(), wn.value, w); save(); renderAll(); });
  const own = rb.querySelector('[data-own-range]'); if (own) {
    own.oninput = () => { const v = +own.value, n = w.frames || 1; own.nextElementSibling.textContent = v + (own.dataset.ownRange == 'speed' ? ' s' : ' fps'); own.style.setProperty('--p', (v - own.min) / (own.max - own.min) * 100 + '%'); w.times = String(Math.max(1, R(own.dataset.ownRange == 'speed' ? v * 1000 / n : 1000 / v))); live(); };
    own.onchange = () => { save(); refreshDoc(); };
  }
  const mo = rb.querySelector('[data-motion]'); if (mo) { const go = effect => mutate(() => { E.setIcon(w, w.path ? {path: w.path, glyph: w.glyph, motion: effect || undefined, moving: !!effect} : {motion: w.motion, moving: w.type != 'animation'}); S.sel = w.id; }); if (mo.tagName == 'SELECT') mo.onchange = () => go(mo.value); else mo.onclick = () => go(); }
  const sw = rb.querySelector('[data-swap]'); if (sw) sw.onclick = () => { S.swap = w.id; S.still = w.type != 'animation'; S.icons = true; setLeft('widgets'); };
  const lk = rb.querySelector('[data-look]'); if (lk) playLook(lk, w);
  const dw = rb.querySelector('[data-draw]'); if (dw) dw.onclick = () => openStudio(w);
  const pk = rb.querySelector('[data-pic]'); if (pk) pk.onchange = () => { const f = pk.files[0]; if (f) setPicture(w, f); };
  const wa = $('#wAct'); if (wa) { wa.oninput = () => { $('#actNote').innerHTML = actNote(wa.value); }; wa.onchange = () => mutate(() => { const a = E.actionName(wa.value); if (a) w.action = a; else delete w.action; }); }
  const wl = $('#wLive'); if (wl) { wl.oninput = () => { $('#liveNote').innerHTML = liveNote(w, wl.value); }; wl.onchange = () => mutate(() => { const n = E.actionName(wl.value); if (n) w.live = n; else delete w.live; }); }
  const tt = $('#tapTo'), ta = $('#tapAnim');
  if (tt) tt.onchange = () => mutate(() => { w.onTap = tt.value ? {to: tt.value, anim: (w.onTap && w.onTap.anim) || 'move_left'} : null; });
  if (ta) ta.onchange = () => mutate(() => { w.onTap.anim = ta.value; });
  rb.querySelectorAll('[data-scrub]').forEach(l => l.addEventListener('pointerdown', e => { e.preventDefault(); const k = l.dataset.scrub, sx = e.clientX, o = w[k]; push(); l.setPointerCapture(e.pointerId);
    const mv = ev => { const v = R(o + (ev.clientX - sx) * (ev.shiftKey ? 5 : 1)); size(k, k == 'w' || k == 'h' ? Math.max(4, v) : v); liveInspector(); live(); };
    const up = () => { l.removeEventListener('pointermove', mv); l.removeEventListener('pointerup', up); save(); renderAll(); }; l.addEventListener('pointermove', mv); l.addEventListener('pointerup', up); }));
}
function renderScreenInfo() {
  const s = cur(), b = S.p.board, pins = E.boardPins(b);
  rb.innerHTML = `<div class="insp-h">${ico(I.screen)}<input id="scrName" value="${esc(s.name)}" aria-label="Screen name" spellcheck="false"></div>
  <div class="sec"><div class="frow"><span class="lbl">Background</span>${colorF('bg', s.bg)}</div></div>
  <div class="sec"><h4>Theme</h4><div class="themes">${E.THEMES.map((t, i) => `<button class="theme" data-th="${i}" title="${t.n}" aria-label="${t.n} theme"><i style="background:${t.bg}"><b style="background:${t.card}"></b><b style="background:${t.acc}"></b><b style="background:${t.card}"></b><b style="background:${t.ink}"></b></i></button>`).join('')}</div></div>
  <div class="sec"><h4>Font for all screens</h4>${faceBtn(S.p.face || '')}</div>
  <div class="sec"><h4>Display</h4><button class="brow" id="chgBoard">${boardShape(b, 34)}<span class="grow"><b><span>${esc(b.name)}</span>${tick(b)}</b><small>${esc(b.brand)}</small></span>${ico(I.right)}</button>
    <dl class="kv"><dt>Panel</dt><dd>${b.size == '—' ? '' : esc(b.size) + ' '}${esc(b.panel)}</dd><dt>Pixels</dt><dd>${b.full ? esc(b.full) + '</dd><dt>Design size</dt><dd>' : ''}${b.w} × ${b.h}</dd><dt>${b.bare ? 'Works with' : 'Chip'}</dt><dd>${b.bare ? esc(E.worksWith(b)) : esc(b.chip)}</dd>${b.colours ? `<dt>Colours</dt><dd>${esc(b.colours)}</dd>` : ''}${b.bare && b.bus ? `<dt>Connection</dt><dd>${E.BUSES[b.bus]}</dd>` : ''}${b.lcd ? `<dt>Driver</dt><dd>${esc(b.lcd)}</dd>` : ''}<dt>Touch</dt><dd>${esc(b.tp) || (b.touch ? 'Yes' : 'No')}</dd></dl>${pins.length ? `<details class="pins"><summary>Pins${ico(I.right)}</summary><dl class="kv"><dt>Bus</dt><dd>${E.BUSES[b.bus]}</dd>${pins.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><a href="${esc(b.src)}" target="_blank" rel="noopener">Source</a></details>` : b.bare && b.src ? `<a class="src" href="${esc(b.src)}" target="_blank" rel="noopener">Source</a>` : ''}</div>`;
  $('#scrName').addEventListener('change', e => setScreenName(s, e.target.value.trim()));
  rb.querySelectorAll('[data-th]').forEach(x => x.onclick = () => applyTheme(E.THEMES[x.dataset.th]));
  $('#chgBoard').onclick = openBoards;
  const fb = rb.querySelector('[data-face]'); fb.onclick = () => facePop(fb, fb.dataset.face, setFont);
  bindColor(rb, (k, v) => { s.bg = v; if (engineState != 'on') scrEl.style.background = v; liveSync(); }, () => { save(); renderAll(); });
}
function bindColor(root, set, done) {
  root.querySelectorAll('[data-sw]').forEach(sw => sw.addEventListener('click', () => {
    const k = sw.dataset.sw, hex = sw.nextElementSibling;
    colorPop(sw, hex.value, 'none' in sw.dataset, v => { set(k, v); const empty = v == 'transparent'; sw.classList.toggle('none', empty); sw.style.background = empty ? '' : v; hex.value = empty ? 'None' : v; }, done);
  }));
  root.querySelectorAll('[data-hex]').forEach(inp => inp.addEventListener('change', () => { let v = inp.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) set(inp.dataset.k, v.toUpperCase()); done(); }));
}
const PALETTE = ['#FFFFFF', '#EFF3F7', '#D3D7DF', '#8D93A1', '#4A5160', '#1F2430', '#0E1525', '#000000', '#E5372C', '#FF8A1E', '#FFC21A', '#2FB457', '#12A594', '#0A6CFF', '#6E56CF', '#E6399B'];
function colorPop(anchor, value, none, set, done) {
  const start = snap(), used = E.usedColors(S.p).slice(0, 16), grid = list => `<div class="cg">${list.map(c => `<button data-c="${c}" style="background:${c}" class="${c == value.toUpperCase() ? 'on' : ''}" aria-label="${c}"></button>`).join('')}</div>`;
  let pushed = false; const apply = v => { if (!pushed) { push(start); pushed = true; } set(v); };
  const el = h(`<div class="cp" role="dialog" aria-label="Colours">${used.length ? `<p>In this project</p>${grid(used)}` : ''}<p>Palette</p>${grid(PALETTE)}<div class="cf"><label class="btn2">Custom<input type="color" value="${/^#/.test(value) ? value : '#ffffff'}"></label>${window.EyeDropper ? `<button class="btn2" data-eye title="Pick from the screen" aria-label="Pick from the screen">${ico(I.dropper)}</button>` : ''}${none ? '<button class="btn2" data-c="transparent">None</button>' : ''}</div></div>`);
  const b = anchor.getBoundingClientRect(), close = popup(el, b.left - 4, b.bottom + 8);
  el.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { apply(x.dataset.c); close(); done(); });
  const own = el.querySelector('input'); own.oninput = () => apply(own.value.toUpperCase()); own.onchange = () => { close(); done(); };
  const eye = el.querySelector('[data-eye]'); if (eye) eye.onclick = () => new EyeDropper().open().then(r => { apply(r.sRGBHex.toUpperCase()); close(); done(); }, () => {});
}
function liveInspector() { const w = selW(); if (!w || S.more.length) return; ['x', 'y', 'w', 'h'].forEach(k => { const i = rb.querySelector(`input[data-k="${k}"]`); if (i && document.activeElement !== i) i.value = w[k]; }); }
function applyTheme(t) { mutate(() => E.applyTheme(cur(), t)); }

/* ---------------- menus and tooltips ---------------- */
let closePop = null;
function popup(el, x, y) {
  if (closePop) closePop();
  document.body.appendChild(el);
  const r = el.getBoundingClientRect(); el.style.left = clamp(x, 8, innerWidth - r.width - 8) + 'px'; el.style.top = Math.max(8, y + r.height > innerHeight - 8 ? innerHeight - r.height - 8 : y) + 'px';
  const back = document.activeElement;
  const out = e => { if (!el.contains(e.target)) close(); }, key = e => { if (e.key == 'Escape') { e.preventDefault(); e.stopPropagation(); close(); if (back && back.isConnected) back.focus(); } };
  const close = () => { el.remove(); document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', key, true); removeEventListener('resize', close); if (closePop == close) closePop = null; };
  document.addEventListener('pointerdown', out, true); document.addEventListener('keydown', key, true); addEventListener('resize', close);
  return closePop = close;
}
function menu(x, y, items) {
  const el = h(`<div class="menu" role="menu" tabindex="-1">${items.map((it, i) => it == '-' ? '<hr>' : `<button role="menuitem" data-i="${i}"${it.bad ? ' class="bad"' : ''}${it.off ? ' disabled' : ''}>${ico(I[it.i])}<span>${it.n}</span>${it.k ? `<kbd>${keys(it.k)}</kbd>` : ''}</button>`).join('')}</div>`);
  const close = popup(el, x, y), all = [...el.querySelectorAll('button:not([disabled])')];
  all.forEach(b => b.onclick = () => { close(); items[b.dataset.i].run(); });
  el.focus({preventScroll: true});
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('keydown', e => { const d = {ArrowDown: 1, ArrowUp: -1}[e.key]; if (d) { e.preventDefault(); const i = all.indexOf(document.activeElement); all[(i + d + all.length + (i < 0 && d < 0 ? 1 : 0)) % all.length].focus(); } e.stopPropagation(); });
}
function widgetMenu(x, y) {
  const ws = selWs(), one = ws.length == 1 ? ws[0] : null, locked = ws.every(w => w.locked), hidden = ws.every(w => w.hidden);
  menu(x, y, [...(one && drawable(one) ? [{i: 'pencil', n: one.image ? 'Edit in the studio' : 'Turn into a drawing', run: () => openStudio(one)}, '-'] : []), {i: 'dup', n: 'Duplicate', k: '⌘D', run: dup}, {i: 'copy', n: 'Copy', k: '⌘C', run: copy}, {i: 'paste', n: 'Paste', k: '⌘V', off: !S.clip, run: () => paste()}, '-',
    {i: 'brush', n: 'Copy style', k: '⌥⌘C', off: !one, run: copyStyle}, {i: 'palette', n: 'Paste style', k: '⌥⌘V', off: !S.look, run: pasteStyle}, '-', {i: 'tpl', n: 'Save to library', run: saveToLibrary}, '-',
    ...(ws.length > 1 && !(ws[0].bunch && ws.every(w => w.bunch == ws[0].bunch)) ? [{i: 'all', n: 'Group', k: '⌘G', run: bunch}] : []), ...(ws.some(w => w.bunch) ? [{i: 'all', n: 'Ungroup', k: '⇧⌘G', run: unbunch}] : []),
    {i: 'front', n: 'Bring to front', k: ']', run: () => order(1)}, {i: 'back', n: 'Send to back', k: '[', run: () => order(0)}, '-',
    {i: locked ? 'unlock' : 'lock', n: locked ? 'Unlock' : 'Lock', run: () => mutate(() => ws.forEach(w => { w.locked = !locked; }))}, {i: hidden ? 'eye' : 'eyeoff', n: hidden ? 'Show' : 'Hide', run: () => mutate(() => ws.forEach(w => { w.hidden = !hidden; }))}, '-',
    {i: 'trash', n: 'Delete', k: '⌫', bad: 1, run: del}]);
}
vp.addEventListener('contextmenu', e => {
  if (S.mode != 'design') return;
  e.preventDefault(); onUp();
  const p = pt(e), w = e.target.closest('#frame') ? hitAt(p) : null;
  if (w) { if (!selIds().includes(w.id)) pick([w.id]); widgetMenu(e.clientX, e.clientY); return; }
  if (S.sel) pick([]);
  menu(e.clientX, e.clientY, [{i: 'paste', n: 'Paste here', k: '⌘V', off: !S.clip, run: () => paste(p)}, {i: 'all', n: 'Select all', k: '⌘A', off: !cur().widgets.length, run: selectAll}, '-', {i: 'add', n: 'Add a widget', run: () => setLeft('widgets')}, {i: 'grid', n: S.grid ? 'Hide grid' : 'Show grid', k: 'G', run: toggleGrid}, {i: 'left', n: 'Upright guide here', run: () => addGuide('v', p.x)}, {i: 'front', n: 'Level guide here', run: () => addGuide('h', p.y)}, ...(cur().guides ? [{i: 'trash', n: 'Remove guides', run: clearGuides}] : []), '-', {i: 'cornersOut', n: 'Fit to view', k: '⇧1', run: fit}, {i: 'camera', n: 'Save as picture', run: screenshot}]);
});
// Every title attribute becomes the editor's own tooltip. A shortcut goes in brackets at the end: "Undo (⌘Z)".
let tipT = 0, tipEl = null, tipFor = null;
function hideTip() { clearTimeout(tipT); if (tipEl) tipEl.remove(); tipEl = tipFor = null; }
function showTip(t) {
  if (!t.isConnected) return;
  const [, text, key] = /^(.*?)(?: \(([^)]+)\))?$/s.exec(t.dataset.tip), b = t.getBoundingClientRect(), side = t.closest('[data-side="right"]');
  tipEl = h(`<div class="tip" role="tooltip"><span>${esc(text)}</span>${key ? `<kbd>${esc(keys(key))}</kbd>` : ''}</div>`); document.body.appendChild(tipEl);
  const r = tipEl.getBoundingClientRect(), under = b.bottom + 8 + r.height < innerHeight;
  tipEl.style.left = clamp(side ? b.right + 8 : b.left + b.width / 2 - r.width / 2, 8, innerWidth - r.width - 8) + 'px';
  tipEl.style.top = (side ? b.top + b.height / 2 - r.height / 2 : under ? b.bottom + 8 : b.top - r.height - 8) + 'px';
}
document.addEventListener('pointerover', e => {
  const t = e.pointerType != 'touch' && e.target.closest && e.target.closest('[title],[data-tip]');
  if (t && t.hasAttribute('title')) { t.dataset.tip = t.title; t.removeAttribute('title'); }
  if (t === tipFor) return;
  const quick = !!tipEl; hideTip(); if (!t || !t.dataset.tip) return;
  tipFor = t; tipT = setTimeout(() => showTip(t), quick ? 60 : 500);
});
document.addEventListener('pointerdown', hideTip, true); document.addEventListener('keydown', hideTip, true); document.addEventListener('wheel', hideTip, {passive: true});

/* ---------------- Design Doctor ---------------- */
let DOC = [];
function refreshDoc() { DOC = E.doctor(S.p, measure); updateDocBadge(); if (S.left == 'doctor') renderLeft(); }
function updateDocBadge() {
  const er = DOC.filter(i => i.sev == 'error').length, wn = DOC.filter(i => i.sev == 'warn').length;
  document.querySelectorAll('[data-t="doctor"],[data-m="doctor"]').forEach(b => { const old = b.querySelector('em'); if (old) old.remove(); if (er || wn) b.appendChild(h(`<em class="${er ? '' : 'warn'}">${er || wn}</em>`)); });
}
const SEV = {error: 0, warn: 1, info: 2};
function renderDoctor(body) {
  const count = s => DOC.filter(i => i.sev == s).length, er = count('error'), wn = count('warn');
  const score = Math.max(0, 100 - er * 15 - wn * 5 - count('info')), col = score >= 85 ? 'var(--ok)' : score >= 60 ? 'var(--warn)' : 'var(--bad)';
  const C = 2 * Math.PI * 22, mem = E.memoryReport(S.p), fixable = DOC.filter(i => i.fix && i.sev != 'info');
  const list = [...DOC].sort((a, b) => (a.screen != S.p.cur) - (b.screen != S.p.cur) || SEV[a.sev] - SEV[b.sev]);
  head('Design Doctor');
  body.innerHTML = `<div class="doc-sum"><svg class="ring" viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" fill="none" stroke="var(--fill2)" stroke-width="5"/><circle cx="26" cy="26" r="22" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C * score / 100} ${C}" transform="rotate(-90 26 26)"/><text x="26" y="31" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)" font-family="var(--f-ui)">${score}</text></svg>
    <div><b>${score < 60 ? 'Needs work' : er || wn ? 'Almost ready' : 'Ready for your display'}</b>${list.length ? `<small>${list.length} ${list.length == 1 ? 'suggestion' : 'suggestions'}</small>` : ''}</div></div>
    ${fixable.length ? `<button class="btn2 wide" id="fixAll">${ico(I.wand)}Fix ${fixable.length == 1 ? 'it' : 'all ' + fixable.length}</button>` : ''}
    ${list.length ? `<div class="issues">${list.map((i, n) => { const s = i.screen != S.p.cur && S.p.screens.find(x => x.id == i.screen); return `<div class="issue ${i.sev}" data-n="${n}" role="button" tabindex="0"><span class="sv"></span><p>${esc(i.msg)}</p>${i.fix ? `<button class="fix" data-fix="${n}">Fix</button>` : ''}${s ? `<small>${esc(s.name)}</small>` : ''}</div>`; }).join('')}</div>` : ''}
    <div class="sub"><div class="sech">Memory</div><div class="mem"><span>Fonts</span><b>${mem.flashFontsKB} KB</b>${mem.flashImagesKB ? `<span>Pictures</span><b>${mem.flashImagesKB} KB</b>` : ''}<span title="Set LV_MEM_SIZE to at least this. The export does it for you.">Widgets</span><b>${mem.lvMemKB} KB</b><span title="One full screen of pixels${mem.fullFrameKB > 320 ? ', which needs PSRAM' : ''}">Full frame</span><b>${mem.fullFrameKB} KB</b></div></div>`;
  body.querySelectorAll('.issue').forEach(el => { const i = list[+el.dataset.n], go = () => { if (i.screen) S.p.cur = i.screen; S.sel = i.widget || null; if (!reveal(selW())) renderAll(); }; el.addEventListener('click', e => { if (!e.target.closest('[data-fix]')) go(); }); el.addEventListener('keydown', e => { if (e.target == el) onEnter(go)(e); }); });
  body.querySelectorAll('[data-fix]').forEach(b => b.onclick = () => mutate(() => E.applyFix(S.p, list[+b.dataset.fix], measure)));
  const fa = $('#fixAll'); if (fa) fa.onclick = fixAll;
}
function fixAll() { let n = 0; mutate(() => { for (let pass = 0; pass < 3; pass++) E.doctor(S.p, measure).filter(i => i.fix && i.sev != 'info').forEach(i => { if (E.applyFix(S.p, i, measure)) n++; }); }); toast(n ? 'Fixed ' + n : 'Nothing to fix'); }

/* ---------------- Device / Live Mirror ---------------- */
const MIR = {port: null, writer: null, on: false, err: ''};
const serialOK = () => 'serial' in navigator;
const showDevice = () => { if (S.left == 'device') renderLeft(); };
function renderDevice(body) {
  const pack = E.packOf(S.p.board), linked = document.querySelector('.livepill');
  head('Device');
  body.innerHTML = `<div class="dev${MIR.on ? ' on' : ''}">${ico(I.usb)}<b>${MIR.on ? 'Connected' : 'See it on your board'}</b><small>${MIR.on ? 'Every change shows up as you make it.' : MIR.err ? esc(MIR.err) : serialOK() ? 'Your design, live over USB.' : 'Open Epixo in Chrome or Edge to connect over USB.'}</small></div>
    <div class="stack"><button class="${MIR.on ? 'btn2' : 'primary'} wide" id="mirBtn"${serialOK() ? '' : ' disabled'}>${MIR.on ? 'Disconnect' : 'Connect'}</button>${MIR.on ? '<button class="btn2 wide" id="mirPush">Send everything again</button>' : ''}</div>
    <div class="sub"><div class="sech">First time</div><ol class="steps">${pack ? '<li>Export the firmware</li><li>Upload it with PlatformIO</li><li>Connect here</li>' : '<li>Export the runtime</li><li>Add your display driver</li><li>Connect here</li>'}</ol><button class="btn2 wide" id="fwBtn">${ico(I.dl)}${pack ? 'Export firmware' : 'Export runtime'}</button></div>
    ${linked ? '' : `<div class="sub"><div class="sech">Claude and ChatGPT</div>${window.EPX_HOSTED ? `<a class="btn2 wide" href="/connect" target="_blank" rel="noopener">${ico(I.spark)}Connect your AI</a>` : '<p class="note" style="margin:0">Run the Epixo server in <code>apps/mcp</code> to let them design here.</p>'}</div>`}`;
  $('#mirBtn').onclick = () => MIR.on ? mirrorClose() : mirrorOpen();
  const mp = $('#mirPush'); if (mp) mp.onclick = () => mirrorSend(E.toScript(S.p));
  $('#fwBtn').onclick = () => openExport(['runtime']);
}
async function mirrorOpen() {
  MIR.err = '';
  if (!serialOK()) { MIR.err = 'USB is not available here.'; showDevice(); return; }
  try {
    MIR.port = await navigator.serial.requestPort();
    await MIR.port.open({baudRate: 921600});
    MIR.writer = MIR.port.writable.getWriter();
    MIR.on = true; showDevice();
    await mirrorSend(E.toScript(S.p));
    toast('Connected. Your board now mirrors the editor.');
  } catch (e) { MIR.on = false; MIR.err = e && e.name == 'NotFoundError' ? 'No port was chosen.' : e && e.name == 'SecurityError' ? 'This view is not allowed to use USB. Run the exported editor locally.' : 'Could not open the port: ' + (e && e.message || e); showDevice(); }
}
async function mirrorClose() { try { MIR.writer && MIR.writer.releaseLock(); await MIR.port.close(); } catch (e) {} MIR.on = false; MIR.port = MIR.writer = null; showDevice(); }
const enc = new TextEncoder();
let mirQ = Promise.resolve();
function mirrorSend(text) { if (!MIR.on || !MIR.writer) return Promise.resolve(); mirQ = mirQ.then(() => MIR.writer.write(enc.encode(text))).catch(e => { MIR.on = false; MIR.err = 'The board disconnected.'; showDevice(); }); return mirQ; }
let mirT;
function mirrorPush() { if (!MIR.on) return; clearTimeout(mirT); mirT = setTimeout(() => mirrorSend(E.scriptScreen(S.p, cur()) + '\nL\t' + E.sid(cur().id) + '\n'), 90); }

/* ---------------- code panel ---------------- */
const LVT = [[8, 'LVGL 8.3 / 8.4'], [9, 'LVGL 9.0 – 9.5'], [96, 'LVGL 9.6+']];
const ASSET = {};
function asset(path) { if (!ASSET[path]) ASSET[path] = fetch(path).then(r => { if (!r.ok) throw new Error(path); return r.text(); }).catch(e => { delete ASSET[path]; throw e; }); return ASSET[path]; }
function confTemplatePath(lv) { return lv == 8 ? 'assets/lv_conf_v8.h' : lv == 96 ? 'assets/lv_conf_v96.h' : 'assets/lv_conf_v9.h'; }
function codeTabs() {
  const tabs = [['c', 'ui.c'], ['h', 'ui.h'], ['conf', 'lv_conf.h'], ['py', 'MicroPython'], ['xml', 'LVGL XML'], ['yaml', 'ESPHome']];
  const pk = E.packOf(S.p.board); if (pk) tabs.push(['pio', 'platformio.ini'], ['main', 'main.cpp']);
  return tabs;
}
async function codeFor(k) {
  const P = S.p, lv = S.lv, pk = E.packOf(P.board);
  if (k == 'c') return {src: E.genC(P, {lvgl: lv, brief: true}), lang: 'c'};
  if (k == 'h') return {src: E.genH(P), lang: 'c'};
  if (k == 'conf') { const t = await asset(confTemplatePath(lv)); return {src: E.genLvConf(t, P, {memKB: Math.max(64, E.memoryReport(P).lvMemKB)}), lang: 'c', note: 'Only the Montserrat sizes this project uses are switched on, which keeps firmware smaller.' + (E.usedFaces(P).length ? ' Other fonts come as their own files in the export.' : '')}; }
  if (k == 'py') return {src: E.genPy(P, {brief: true}), lang: 'py', note: 'For the LVGL MicroPython binding (lv_micropython, LVGL 9.x).'};
  if (k == 'xml') { const xs = E.genXML(P), late = xs.firstTab.filter(n => !n.startsWith(P.screens[0].name + '/')); return {src: xs.map(x => '<!-- ' + x.name + '.xml -->\n' + x.xml).join('\n'), lang: 'xml', note: (xs.skipped.length ? 'LVGL XML cannot hold a spinner, an LED or an empty picture, so these are left out: ' + xs.skipped.join(', ') + '.' : 'Loads with the LVGL XML module (LVGL 9.4, LV_USE_XML). Fonts are registered by epixo_xml_init.c in the export.') + (late.length ? ' These open on their first tab: ' + late.join(', ') + '.' : '')}; }
  if (k == 'yaml') { const y = E.genYAML(P); return {src: y.yaml, lang: 'yaml', note: y.skipped.length ? 'ESPHome has no chart widget, so these are left out: ' + y.skipped.join(', ') + '.' : 'Merge into your device YAML and set lvgl: displays to your display id.'}; }
  if (k == 'pio') return {src: E.boardPlatformio(P, pk), lang: 'ini', note: pk.kind == 'espanel' ? 'ESP32_Display_Panel ships its LVGL port for LVGL 8, so this project uses the LVGL 8.4 build of your UI.' : null};
  if (k == 'main') return {src: E.mainForPack(P, pk, 'ui'), lang: 'c'};
  return {src: '', lang: 'c'};
}
function hl(src, lang) {
  const re = lang == 'xml' ? /("(?:[^"\\]|\\.)*")|(<\/?[\w:-]+|\/?>)|(\b[\w:-]+(?==))|(\b0x[0-9A-F]+\b|\b\d+\b)/g
    : lang == 'yaml' ? /("(?:[^"\\]|\\.)*")|(^\s*-?\s*[\w.]+(?=:))|(\b0x[0-9A-F]+\b|\b\d+(?:ms|s|deg|%)?\b)|(\b(?:true|false|CENTER|COVER|TRANSP|MOVE_LEFT|MOVE_RIGHT|FADE_IN|LEFT|RIGHT)\b)/gm
    : lang == 'ini' ? /(^\s*;.*$)|(^\[[^\]]+\])|(^[\w.]+(?=\s*=))|(https?:\/\/\S+)/gm
    : /("(?:[^"\\]|\\.)*")|(#\s*\w+|\/\*[\s\S]*?\*\/|\/\/.*$)|(\b(?:void|static|if|else|return|const|NULL|extern|true|false|True|False|None|import|as|for|in|lambda|def|while|char|int|size_t|unsigned|long|uint32_t|uint8_t)\b)|(\b0x[0-9A-Fa-f]+\b|\b\d+\b)|(\b[A-Za-z_]\w*(?=\())|(\bLV_[A-Z0-9_]+\b|\blv\.[A-Z_]+(?:\.[A-Z_0-9]+)*)/gm;
  let o = '', i = 0, m; src = String(src);
  while ((m = re.exec(src))) {
    o += esc(src.slice(i, m.index)); const t = m[0]; let c;
    if (lang == 'xml') c = m[1] ? 'tk-s' : m[2] ? 'tk-t' : m[3] ? 'tk-f' : 'tk-n';
    else if (lang == 'yaml') c = m[1] ? 'tk-s' : m[2] ? 'tk-y' : m[3] ? 'tk-n' : 'tk-k';
    else if (lang == 'ini') c = m[1] ? 'tk-p' : m[2] ? 'tk-k' : m[3] ? 'tk-y' : 'tk-s';
    else c = m[1] ? 'tk-s' : m[2] ? (t.startsWith('/') ? 'tk-p' : 'tk-k') : m[3] ? 'tk-k' : m[4] ? 'tk-n' : m[5] ? 'tk-f' : 'tk-p';
    o += `<span class="${c}">${esc(t)}</span>`; i = m.index + t.length; if (t === '') re.lastIndex++;
  }
  o += esc(src.slice(i));
  return o.split('\n').map(l => `<span class="ln">${l || ' '}</span>`).join('');
}
let codeT;
function queueCode() { if (!S.code) return; clearTimeout(codeT); codeT = setTimeout(renderCode, 150); }
const lvSelect = () => `<select class="lvsel" id="lvSel" aria-label="LVGL version">${LVT.map(([v, n]) => `<option value="${v}"${S.lv == v ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
function setLv(v) { S.lv = +v; S.p.lvgl = S.lv; save(); queueCode(); }
async function renderCode() {
  $('#codePanel').hidden = !S.code; $('#app').classList.toggle('codeopen', S.code); $('#codeBtn').classList.toggle('on', S.code);
  if (!S.code) return;
  const tabs = codeTabs(); if (!tabs.some(t => t[0] == S.ctab)) S.ctab = 'c';
  $('#codeTabs').innerHTML = `<div class="stabs">${tabs.map(([k, n]) => `<button class="stab${S.ctab == k ? ' on' : ''}" data-c="${k}">${n}</button>`).join('')}</div>${lvSelect()}<button class="x" id="copyCode" title="Copy" aria-label="Copy">${ico(I.copy)}</button><button class="x" id="closeCode" title="Close (⌘/)" aria-label="Close code">${ico(I.close)}</button>`;
  $('#codeTabs').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.ctab = b.dataset.c; renderCode(); });
  $('#codeTabs .on').scrollIntoView({block: 'nearest', inline: 'nearest'});
  $('#lvSel').onchange = e => setLv(e.target.value);
  $('#closeCode').onclick = toggleCode;
  let out;
  try { out = await codeFor(S.ctab); } catch (e) { out = {src: '/* This file could not be loaded here. It is included in the export. */', lang: 'c'}; }
  const note = $('#codeNote'); note.hidden = !out.note; note.textContent = out.note || '';
  $('#codePre').innerHTML = hl(out.src, out.lang);
  $('#copyCode').onclick = () => copyText(out.src, 'Copied');
}
function copyText(t, msg) {
  const fb = () => { const r = document.createRange(); r.selectNodeContents($('#codePre')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast(keys('Selected. Press ⌘C to copy')); };
  try { navigator.clipboard.writeText(t).then(() => toast(msg), fb); } catch (e) { fb(); }
}
function toggleCode() { S.code = !S.code; renderCode(); setTimeout(() => S.lastFit && fit(), 10); }

/* ---------------- header & render ---------------- */
function renderHeader() {
  const b = S.p.board; $('#pname').value = S.p.name;
  $('#boardChip').innerHTML = `${ico(I.chip)}<b>${esc(b.name)}</b><em>${b.w} × ${b.h}</em>${ico(I.chev)}`;
  $('#undoBtn').disabled = !S.hist.length; $('#redoBtn').disabled = !S.fut.length;
}
function renderSel() {
  renderOverlay(); renderInspector();
  if (S.left != 'layers') return;
  const rows = document.querySelectorAll('#leftBody .row[data-id]'), ids = selIds();
  if (rows.length == cur().widgets.length) rows.forEach(r => r.classList.toggle('sel', ids.includes(r.dataset.id))); else renderLeft();
}
function renderAll() { DOC = E.doctor(S.p, measure); renderHeader(); renderCanvas(); renderOverlay(); renderLeft(); renderInspector(); updateDocBadge(); queueCode(); renderAskMode(); ownSizes(); }

/* ---------------- actions ---------------- */
function addCopy(src, dx, dy) {
  const n = Object.assign(JSON.parse(JSON.stringify(src)), {id: 'w' + (++S.p.seq)});
  S.p.counts[n.type] = (S.p.counts[n.type] || 0) + 1; n.name = E.uniqueWidgetName(cur(), E.TYPES[n.type].n.replace(/\W/g, '') + S.p.counts[n.type]);
  n.x = R(clamp(n.x + dx, 0, Math.max(0, BW() - n.w))); n.y = R(clamp(n.y + dy, 0, Math.max(0, BH() - n.h)));
  if (n.onTap && !S.p.screens.some(s => s.id == n.onTap.to)) n.onTap = null;
  cur().widgets.push(n); return n;
}
// Copied tabs bring what is on them. The copies move together, and only what is not on copied tabs ends up selected.
function addCopies(list, dx, dy, keepNames) {
  const b = boxOf(list); dx = clamp(dx, -b.x, Math.max(-b.x, BW() - b.w - b.x)); dy = clamp(dy, -b.y, Math.max(-b.y, BH() - b.h - b.y));
  mutate(() => {
    const s = cur(), made = list.map(w => { const n = addCopy(w, dx, dy); if (keepNames && w.name) n.name = E.uniqueWidgetName(s, w.name, n); return n; }), own = made.filter(w => { const t = E.tabOf(s, w); if (t && made.includes(t.tabs)) return false; E.settle(s, w); return true; });
    const as = {}; made.forEach(w => { if (w.bunch) w.bunch = as[w.bunch] = as[w.bunch] || 'g' + (++S.p.seq); });
    S.sel = own[0].id; S.more = own.slice(1).map(w => w.id);
  });
}
const selAll = () => E.withPages(cur(), selWs());
function dup() { const ws = selAll(); if (ws.length) addCopies(ws, 12, 12); }
function copy() { const ws = selAll(); if (!ws.length) return; S.clip = JSON.parse(JSON.stringify(ws)); toast(ws.length > 1 ? 'Copied ' + ws.length : 'Copied'); }
function paste(at) { if (!S.clip) return; const b = boxOf(S.clip); addCopies(S.clip, at ? at.x - b.x : 12, at ? at.y - b.y : 12); }
function del() { const ws = selAll(); if (ws.length) mutate(() => { cur().widgets = cur().widgets.filter(x => !ws.includes(x)); S.sel = null; }); }
function order(front) { const ws = selWs(); if (ws.length) mutate(() => E.stack(cur(), ws, front)); }
function copyStyle() { const w = selW(); if (w) { S.look = JSON.parse(JSON.stringify(w)); toast('Style copied'); } }
function pasteStyle() { const ws = selWs(); if (S.look && ws.length) mutate(() => ws.forEach(w => E.copyLook(S.look, w))); }
function selectAll() { pick(cur().widgets.filter(w => E.showing(cur(), w) && !w.locked).map(w => w.id)); }
function toggleGrid() { S.grid = !S.grid; try { localStorage.setItem('epixo.grid', S.grid ? '1' : ''); } catch (e) {} $('#gridBtn').classList.toggle('on', S.grid); renderOverlay(); }
function setBoard(b) {
  const o = S.p.board; if (o.id == b.id && o.w == b.w && o.h == b.h) return;
  let toRound = false;
  mutate(() => { toRound = E.adaptToBoard(S.p, b); });
  TH = null; fit(); flashFrame();
  toast('Fitted to ' + b.w + ' × ' + b.h + (toRound ? ', inside the circle' : ''));
}
function flashFrame() { const f = $('#frame'); f.classList.remove('flash'); void f.offsetWidth; f.classList.add('flash'); }

/* ---------------- modals ---------------- */
function modal(html, onClose) {
  const root = $('#modalRoot'), sc = h(`<div class="scrim">${html}</div>`); root.appendChild(sc);
  const back = document.activeElement, sheet = sc.firstElementChild;
  sheet.tabIndex = -1; sheet.focus({preventScroll: true});
  let closed = false;
  const close = () => { if (closed) return; closed = true; if (sc.contains(document.activeElement) && back && back.isConnected) back.focus({preventScroll: true}); sc.classList.add('out'); setTimeout(() => sc.remove(), 220); document.removeEventListener('keydown', k); onClose && onClose(); };
  const k = e => {
    if (sc != root.lastElementChild) return;
    if (e.key == 'Escape') { e.stopPropagation(); close(); }
    if (e.key == 'Tab') {
      const all = [...sc.querySelectorAll('button, input, select, textarea, a[href]')].filter(x => !x.disabled && x.offsetParent), at = document.activeElement;
      const to = e.shiftKey ? (at == all[0] || at == sheet) && all[all.length - 1] : at == all[all.length - 1] && all[0];
      if (to) { e.preventDefault(); to.focus(); }
    }
  };
  document.addEventListener('keydown', k); sc.addEventListener('pointerdown', e => { if (e.target == sc) close(); }); sc.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
  return {el: sc, close};
}
const xBtn = `<button class="x" data-x aria-label="Close">${ico(I.close)}</button>`;
function confirmSheet(title, body, act, fn) { const m = modal(`<div class="sheet sm" role="alertdialog" aria-label="${title}"><div class="sheet-h"><div class="grow"><h2>${title}</h2><p>${body}</p></div></div><div class="sheet-f"><span class="grow"></span><button class="btn2" data-x>Cancel</button><button class="primary bad" id="cfm">${act}</button></div></div>`); m.el.querySelector('#cfm').onclick = () => { m.close(); fn(); }; }
// Blue when it is ready to use, green on a board whose display driver is the maker's to add.
const tick = b => E.isVerified(b) ? `<svg class="tick${E.isReady(b) ? '' : ' checked'}" viewBox="0 0 256 256" role="img" aria-label="${E.isReady(b) ? 'Ready to use' : 'Verified'}"><title>${E.isReady(b) ? 'Ready to use, checked' : 'Pins checked'} against the maker's own page or an official driver</title><rect x="72" y="76" width="112" height="104" fill="#fff"/><path d="M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82Zm-52.2,6.84-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z"/></svg>` : '';
function boardShape(b, k) { const s = (k || 34) / Math.max(b.w, b.h); return `<span class="bshape"><i style="width:${R(b.w * s)}px;height:${R(b.h * s)}px;border-radius:${b.round ? '50%' : '4px'}"></i></span>`; }

let brandSel = null, bFilter = 'all', bRot = null;
const BOARD_FILTERS = {all: ['All', () => true], ...Object.fromEntries(E.KINDS.map(k => [k.id, [k.name, k.is]])), ready: ['Ready to use', b => b.ready], round: ['Round', b => b.round], touch: ['Touch', b => b.touch]};
function openBoards() {
  const brands = [...new Set(E.BOARDS.map(b => b.brand))];
  brandSel = brandSel || S.p.board.brand; if (!brands.includes(brandSel)) brandSel = 'All';
  bRot = S.p.board.rot || 0;
  const m = modal(`<div class="sheet" style="height:min(720px,100%)"><div class="sheet-h"><div class="grow"><h2>Choose your display</h2></div><label class="search" style="width:min(260px,44vw)">${ico(I.search)}<input id="bq" placeholder="Search" aria-label="Search displays" autocomplete="off"></label>${xBtn}</div>
    <div class="sheet-b flush"><div class="boards"><div class="brands" id="brandList"></div><div class="bgrid">
      <div class="rotrow"><div class="bfilter" id="bFilter">${Object.entries(BOARD_FILTERS).map(([k, f]) => `<button data-f="${k}">${f[0]}</button>`).join('')}</div><button class="tbtn" id="rotSel" title="Turn the display 90°" aria-label="Turn the display 90°">${ico(I.rotate)}</button></div>
      <div class="bcards" id="bcards"></div>
      <div class="custom"><b>Custom size</b><input class="fld" id="cw" type="number" value="${S.p.board.w}" aria-label="Width"><span class="lbl">×</span><input class="fld" id="ch" type="number" value="${S.p.board.h}" aria-label="Height"><span class="lbl">Round</span><button class="toggle" id="cr" role="switch" aria-label="Round"></button><button class="btn2" id="capply">Use</button></div></div></div></div></div>`);
  const find = s => m.el.querySelector(s);
  const draw = () => {
    const q = find('#bq').value.toLowerCase(), ok = BOARD_FILTERS[bFilter][1];
    const list = E.BOARDS.filter(b => ok(b) && (q ? E.boardMatch(b, q) : brandSel == 'All' || b.brand == brandSel));
    find('#brandList').innerHTML = ['All', ...brands].map(n => `<button data-b="${esc(n)}" class="${!q && n == brandSel ? 'on' : ''}">${esc(n)}</button>`).join('');
    m.el.querySelectorAll('#bFilter button').forEach(b => b.classList.toggle('on', b.dataset.f == bFilter));
    find('#rotSel').classList.toggle('on', bRot == 90);
    let kind = '';
    find('#bcards').innerHTML = list.map(b => { const g = E.groupOf(b), head = !q && brandSel != 'All' && g != kind && list.some(x => E.groupOf(x) != g) ? `<h3>${kind = g}</h3>` : ''; const d = E.withRotation(b, bRot); return `${head}<button class="bcard${b.id == S.p.board.id ? ' on' : ''}" data-id="${b.id}">${boardShape(d, 36)}<span class="grow"><b>${esc(b.name)}${tick(b)}</b><small>${esc(b.size)} ${esc(b.panel)} · ${b.full || d.w + ' × ' + d.h}</small><small>${esc(E.madeOf(b))}</small></span></button>`; }).join('') || `<div class="empty" style="grid-column:1/-1">${ico(I.search)}Nothing found. Set a custom size below.</div>`;
    m.el.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { brandSel = x.dataset.b; find('#bq').value = ''; draw(); });
    m.el.querySelectorAll('.bcard').forEach(x => x.onclick = () => { setBoard(E.withRotation(E.BOARDS.find(b => b.id == x.dataset.id), bRot)); m.close(); });
  };
  m.el.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { bFilter = x.dataset.f; if (!E.BOARDS.some(b => b.brand == brandSel && BOARD_FILTERS[bFilter][1](b))) brandSel = 'All'; draw(); });
  find('#rotSel').onclick = () => { bRot = bRot ? 0 : 90; draw(); };
  draw(); find('#bq').addEventListener('input', draw);
  const cr = find('#cr'); cr.classList.toggle('on', !!S.p.board.round); cr.onclick = () => cr.classList.toggle('on');
  find('#capply').onclick = () => { const w = clamp(+find('#cw').value || 320, 32, 3840), hh = clamp(+find('#ch').value || 240, 32, 3840), r = cr.classList.contains('on'); setBoard({id: `custom-${w}-${hh}-${r ? 'r' : 's'}`, brand: 'Custom', name: `${w}×${hh} display`, size: '—', w, h: hh, round: r, panel: 'Custom', chip: 'Any', touch: true, lcd: '', tp: '', pack: null, v: 'spec', src: '', rot: 0}); m.close(); };
  if (!isMob()) find('#bq').focus();
}

/* ---------------- AI ---------------- */
function aiSpec() {
  const b = S.p.board;
  return `Display: ${b.w}x${b.h} px ${b.round ? 'ROUND (circular: keep every widget inside the inscribed circle, about a 16% margin from each edge)' : 'rectangular'}. ${b.look ? 'It shows ONE COLOUR: use only #000000 and #FFFFFF, with a ' + (b.look == 'dark' ? 'black' : 'white') + ' background. ' : ''}Coordinates are integers, origin top-left, every widget fully inside the screen.
Style: premium and calm like iOS. Generous spacing, rounded cards (radius 16-28 scaled to the screen), light background like #EFF3F7, or black #000000 on an OLED or AMOLED display, white cards, one accent colour, clear hierarchy, large readable text, touch targets at least ${Math.max(32, R(Math.min(b.w, b.h) * 0.09))} px.
Fonts: font is the text size, one of ${E.FONTS.join(',')}. Any widget with text may also have face, one of ${Object.entries(E.FACES).map(([k, f]) => k + ' (' + f.d + ')').join(', ')}${Object.entries(S.p.fonts || {}).map(([k, f]) => ', ' + k + ' (the maker\'s own font "' + f.n + '", only in sizes ' + Object.keys(f.sizes).join(',') + ')').join('')}. Without face the text is ${faceName(S.p.face)}. Use at most two faces. Text is plain ASCII (no emoji, no degree sign). Draw order matters: cards first, widgets on top.
Widget types and fields (all optional except type,x,y,w,h):
label{text,fg,font,align:"left"|"center"|"right",valign:"top"|"center"|"bottom"}
button{text,bg,fg,font,radius}
switch{checked,accent}
slider{value,min,max,accent}
arc{value,min,max,accent,thick,showValue,fg,font} (a gauge; w equals h)
bar{value,min,max,accent,radius}
checkbox{text,checked,accent,fg,font}
panel{bg,radius,shadow} (a card)
icon{icon: one of ${Object.keys(E.ICONS).join(',')}; fg}
dropdown{options:"A\\nB\\nC",bg,fg,font,radius}
chart{data:"comma separated numbers",accent,bg,radius}
spinner{accent}
led{checked,accent}
Each widget may have "name" (letters and digits). A label, arc, bar, slider, switch, checkbox, led, chart, dropdown or roller that shows a sensor reading should have "live", the name of the reading, like "temperature". In a label the reading replaces the first number and keeps its decimals. Colours are "#RRGGBB".`;
}
function sanitize(d) {
  const hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v.toUpperCase() : null;
  const out = {name: String((d && d.name) || 'AI Screen').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 24) || 'AI Screen', bg: hex(d && d.bg) || E.C.bg, widgets: []};
  for (const w of (Array.isArray(d && d.widgets) ? d.widgets.slice(0, 60) : [])) { const p = E.cleanWidget(S.p.board, w); if (p) out.widgets.push(p); }
  return out;
}
function pickTemplate(t) { t = t.toLowerCase(); const map = [['lock', /lock|keypad|pin|door/], ['thermostat', /thermo|heat|temp|climate|hvac|fan/], ['weather', /weather|forecast|rain|sun/], ['music', /music|player|song|audio|radio/], ['fitness', /fit|ring|step|health|activity|workout/], ['energy', /energy|solar|power|battery|inverter|chart|monitor|sensor|plant|air/], ['settings', /setting|toggle|list|menu|config/]]; for (const [k, r] of map) if (r.test(t)) return k; return 'home'; }
function aiErrHTML(c) { return c == 'signed_out' && window.EPX_HOSTED ? 'Sign in to use AI design. <a href="/login?next=/editor">Sign in</a>' : c == 'no_credits' && window.EPX_HOSTED ? 'You have used all your AI credits. You can still <a href="/connect" target="_blank">design with Claude or ChatGPT</a> for free.' : esc(aiErr(c)); }
function aiErr(c) { return c == 'signed_out' ? 'Sign in to use AI design.' : c == 'no_credits' ? 'You have used all your AI credits.' : c == 'ai_off' ? 'AI is not switched on for this site yet.' : c == 'rate_limited' ? 'Too many requests right now. Try again in a minute.' : c == 'invalid_json' || c == 'empty' ? 'The design came back incomplete. Try again or ask for fewer elements.' : c == 'refused' ? 'That request was declined. Try describing it differently.' : c == 'image_rejected' ? 'That image could not be read. Try a JPEG or PNG under 20 MB.' : c == 'images_unavailable' ? 'Image input is not available in this view.' : 'Something interrupted the request. Try again.'; }
// Builds a screen from a sketch, screenshot or photo. Words go through the AI bar instead.
function openAI() {
  let mode = 'new', ctl = null, img = null;
  const m = modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>Build from a picture</h2></div>${xBtn}</div><div class="sheet-b ai">
    <label class="drop" id="drop"><input type="file" id="imgIn" accept="image/png,image/jpeg,image/webp" hidden><span id="dropIn">${ico(I.image)}</span><b>Drop a sketch, screenshot or photo</b></label>
    <textarea id="aiq" placeholder="Anything to add? (optional)" aria-label="Notes" style="min-height:64px"></textarea>
    <div class="airow"><div class="radio" id="aimode"><button data-m="new" class="on">New screen</button><button data-m="replace">Replace this one</button></div><span class="grow"></span><button class="btn2" id="aistop" hidden>Stop</button><button class="primary" id="aigo">Build</button></div><div class="status" id="aist" role="status"></div></div></div>`, () => ctl && ctl.abort());
  const find = s => m.el.querySelector(s), st = find('#aist'), go = find('#aigo'), stop = find('#aistop'), drop = find('#drop'), b = S.p.board;
  const use = f => { if (!f || !/^image\//.test(f.type)) return; img = f; const im = new Image(); im.alt = ''; im.src = URL.createObjectURL(f); find('#dropIn').replaceChildren(im); drop.querySelector('b').textContent = f.name; };
  find('#imgIn').onchange = e => use(e.target.files[0]);
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); }); drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); use(e.dataTransfer.files[0]); });
  m.el.querySelectorAll('#aimode button').forEach(x => x.onclick = () => { mode = x.dataset.m; m.el.querySelectorAll('#aimode button').forEach(y => y.classList.toggle('on', y == x)); });
  stop.onclick = () => ctl && ctl.abort();
  go.onclick = async () => {
    if (!img) { st.textContent = 'Choose a picture first.'; return; }
    await capsReady;
    if (!CAP.sample) { st.textContent = 'AI is not available here.'; return; }
    ctl = new AbortController(); go.disabled = true; stop.hidden = false;
    try {
      st.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>Building your screen';
      const text = find('#aiq').value.trim();
      const prompt = 'You design embedded touch screen UIs that run on LVGL. Create ONE screen.\n' + aiSpec() + '\nRebuild the attached image (a sketch, screenshot or photo of a UI) as this screen. Keep its layout and content, clean it up, and make it look premium. ' + (text ? 'Notes: ' + text.slice(0, 500) : '') + '\nReply with only JSON: {"name":"ScreenName","bg":"#RRGGBB","widgets":[{"type":"label","name":"Title","x":24,"y":20,"w":300,"h":40,"text":"Hello","fg":"#0E1525","font":28}]} with 6 to 30 widgets.';
      const scr = sanitize(await CAP.sample.json(prompt, {signal: ctl.signal, cache: false, modelTier: 'default', images: img})); if (!scr.widgets.length) throw {code: 'empty'};
      mutate(() => { const ws = scr.widgets.map(([t, p]) => E.mkW(S.p, t, p)).filter(Boolean); ws.forEach(w => { if (w.type == 'label' && !w.valign) w.valign = 'center'; }); const holder = {widgets: []}; ws.forEach(w => { w.name = E.uniqueWidgetName(holder, w.name, w); holder.widgets.push(w); });
        if (mode == 'replace') { const c = cur(); c.widgets = ws; c.bg = scr.bg; } else { const s = E.mkScreen(S.p, scr.name, scr.bg); s.widgets = ws; S.p.cur = s.id; } S.sel = null; });
      m.close(); toast('Built ' + cur().name);
    } catch (e) { const c = e && e.code; if (c == 'cancelled') st.textContent = 'Stopped.'; else if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(c)) st.textContent = 'AI is not allowed here.'; else st.innerHTML = aiErrHTML(c); }
    finally { go.disabled = false; stop.hidden = true; ctl = null; }
  };
}

/* ---------------- AI bar ---------------- */
const AI = {mode: 'edit', chat: [], ctl: null, open: false};
const askIn = $('#askIn'), askGo = $('#askGo'), askPop = $('#askPop'), askForm = $('#ask');
const SUGGEST = {
  edit: ['Make the title bigger and centre it', 'Switch this screen to a dark theme', 'Add a battery bar under the header', 'Fix everything Design Doctor found'],
  new: ['A thermostat with a big dial and fan modes', 'A bike computer with speed, distance and time', 'A 3D printer status screen with progress', 'An air quality monitor with an AQI gauge']
};
function renderAskMode() { askIn.placeholder = AI.mode == 'edit' ? 'Ask AI to change ' + cur().name : 'Describe a new screen'; }
function setAsk(mode) { AI.mode = mode; renderAskMode(); if (AI.open) renderAskPop(); askIn.focus(); }
function renderAskPop() {
  askPop.hidden = !AI.open;
  if (!AI.open) return;
  askPop.innerHTML = `<div class="ah"><div class="radio">${[['edit', 'This screen'], ['new', 'New screen']].map(([k, n]) => `<button data-m="${k}" class="${AI.mode == k ? 'on' : ''}">${n}</button>`).join('')}</div><button class="x" id="askX" aria-label="Close">${ico(I.close)}</button></div>
    ${AI.chat.length ? `<div class="chat" id="askLog">${AI.chat.map(c => `<div class="msg ${c.cls}">${esc(c.text)}</div>`).join('')}</div>` : `<div class="sugg">${SUGGEST[AI.mode].map(t => `<button class="pchip">${esc(t)}</button>`).join('')}</div>`}`;
  const log = askPop.querySelector('#askLog'); if (log) log.scrollTop = log.scrollHeight;
  askPop.querySelector('#askX').onclick = () => { AI.open = false; renderAskPop(); };
  askPop.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setAsk(b.dataset.m));
  askPop.querySelectorAll('.pchip').forEach(b => b.onclick = () => { askIn.value = b.textContent; askGo.disabled = false; askForm.requestSubmit(); });
}
function aiSay(cls, text) {
  AI.chat.push({cls, text}); if (AI.chat.length > 40) AI.chat.shift();
  if (askPop.hidden) return null;
  const log = askPop.querySelector('#askLog');
  if (AI.chat.length == 1 || !log || askPop.querySelector('.sugg')) { renderAskPop(); return askPop.querySelector('#askLog').lastElementChild; }
  const el = h(`<div class="msg ${cls}">${esc(text)}</div>`);
  // Steps the AI takes go above its reply, which is still being written.
  if (cls == 'tool' && AI.pending && AI.pending.isConnected) { log.insertBefore(el, AI.pending); const c = AI.chat.pop(), i = AI.chat.lastIndexOf(AI.chat.filter(x => x.cls == 'ai').pop()); AI.chat.splice(i < 0 ? AI.chat.length : i, 0, c); }
  else log.appendChild(el);
  log.scrollTop = 1e9;
  return el;
}
askIn.addEventListener('input', () => { askGo.disabled = !askIn.value.trim() && !AI.ctl; });
askIn.addEventListener('focus', () => { if (!AI.open) { AI.open = true; renderAskPop(); } });
askIn.addEventListener('keydown', e => { if (e.key == 'Escape') { e.stopPropagation(); if (AI.ctl) AI.ctl.abort(); else { AI.open = false; renderAskPop(); askIn.blur(); } } });
document.addEventListener('pointerdown', e => { if (AI.open && !AI.ctl && !e.target.closest('#askPop,#ask,.scrim,.toast')) { AI.open = false; renderAskPop(); } });
askForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (AI.ctl) { AI.ctl.abort(); return; }
  const text = askIn.value.trim(); if (!text) return;
  AI.open = true; if (!AI.chat.length) renderAskPop();
  aiSay('me', text); askIn.value = '';
  await capsReady;
  if (!CAP.sample) {
    if (document.querySelector('.livepill')) aiSay('ai', 'This editor is linked to your AI app. Ask Claude or ChatGPT there, and every change appears here as it happens.');
    else if (AI.mode == 'new') { const k = pickTemplate(text), b = S.p.board; mutate(() => { const ss = E.addTemplate(S.p, k, b.w, b.h, b.round); S.p.cur = ss[0].id; S.sel = null; }); aiSay('ai', 'AI is not available in this view, so I started you from the closest template: ' + E.TPL[k].n + '. Change anything you like.'); }
    else aiSay('ai', 'AI is not available in this view. On the Epixo website, or with Claude or ChatGPT connected through the Epixo MCP server, I can edit this screen for you.');
    return;
  }
  runAgent(text);
});
async function runAgent(text) {
  AI.ctl = new AbortController(); askForm.classList.add('busy'); askGo.disabled = false; askGo.innerHTML = ico(I.stop);
  let pushed = false;
  const tools = E.AI_TOOLS.filter(t => t.name != 'get_code').map(t => ({name: t.name, description: t.description, inputSchema: t.inputSchema, execute: inp => {
    const b0 = S.p.board, before = E.READ_ONLY[t.name] ? null : snap();
    const out = E.runTool(S.p, t.name, inp, measure);
    if (before && snap() != before) {
      if (!pushed) { S.hist.push(before); if (S.hist.length > 150) S.hist.shift(); S.fut = []; pushed = true; }
      fixSel(); boardChanged(b0); if (b0.id != S.p.board.id) { TH = null; fit(); }
      renderAll(); flashFrame(); aiSay('tool', '✓ ' + E.toolNote(t.name, inp));
    }
    return out;
  }}));
  const w = selW();
  const rules = 'You are Epixo AI inside a visual editor for LVGL screens on any display. Use the tools to do what the maker asks, then reply in one or two short, friendly sentences saying what you did. Never paste JSON or code in the reply.\n' + E.DESIGN_RULES +
    '\nThe board is ' + S.p.board.brand + ' ' + S.p.board.name + ', ' + S.p.board.w + ' x ' + S.p.board.h + (S.p.board.round ? ', round' : '') + '. The open screen is "' + cur().name + '".' + (w ? ' The maker has selected the widget "' + w.name + '"; "this" or "it" usually means that widget.' : '') +
    (AI.mode == 'new' ? '\nThe maker wants a NEW screen: build it in one design_screen call with every widget, then check_design and fix what it finds.' : '\nThe maker wants changes to the open screen: call get_screen first, keep edits minimal and precise, then check_design.');
  const turns = [{role: 'user', content: rules}];
  AI.chat.filter(c => c.cls == 'me' || c.cls == 'ai').slice(-8).forEach(c => turns.push({role: c.cls == 'me' ? 'user' : 'assistant', content: c.text}));
  const bubble = AI.pending = aiSay('ai', '…');
  try {
    const r = await CAP.sample(turns, {signal: AI.ctl.signal, tools, modelTier: 'default', onText: ({text: t}) => { if (bubble) bubble.textContent = t.split('\n\n').pop() || t; }});
    const fin = (r.text.split('\n\n').filter(Boolean).pop() || 'Done.').trim();
    if (bubble) bubble.textContent = fin; AI.chat.filter(c => c.cls == 'ai').pop().text = fin;
  } catch (e) {
    const msg = e && e.code == 'cancelled' ? 'Stopped. Changes so far are kept, and ⌘Z undoes them.' : e && e.code == 'tools_unavailable' ? 'AI cannot edit screens in this view.' : aiErr(e && e.code);
    if (bubble) { bubble.textContent = msg; if (window.EPX_HOSTED && (e && (e.code == 'signed_out' || e.code == 'no_credits'))) bubble.innerHTML = aiErrHTML(e.code); }
    AI.chat.filter(c => c.cls == 'ai').pop().text = msg;
  } finally {
    if (pushed) save();
    AI.ctl = null; AI.pending = null; askForm.classList.remove('busy'); askGo.innerHTML = ico(I.send); askGo.disabled = !askIn.value.trim(); renderHeader();
  }
}

/* ---------------- export ---------------- */
// A picture at the display's own size, or up to 'side' pixels long to stay sharp on the website.
async function renderPNG(scr, side, P = S.p) {
  const th = await thumbEngine(); if (!th) return null;
  const o = P.board, big = side ? E.enlarge({...P, screens: [scr]}, side / Math.max(o.w, o.h)) : {...P, screens: [scr]}, b = big.board, script = 'X\n' + E.scriptScreen(big, big.screens[0]) + '\nL\t' + E.sid(scr.id) + '\n';
  await th.ready(script);
  if (th.w != b.w || th.h != b.h) th.init(b.w, b.h);
  th.exec(script);
  const cv = document.createElement('canvas'); cv.width = b.w; cv.height = b.h; th.img = null; th.renderTo(cv.getContext('2d'), 500);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
async function saveFile(filename, data, st) {
  await capsReady;
  if (!CAP.downloads && !window.epixoHost) {
    const blob = data instanceof Blob ? data : new Blob([data]), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); if (st) st.textContent = 'Saved ' + filename + '.'; return true;
  }
  if (!CAP.downloads) { if (st) st.textContent = 'Downloads are not available in this view. Copy files from the Code panel instead.'; return false; }
  try { await CAP.downloads.save({filename, data}); if (st) st.textContent = 'Saved ' + filename + '.'; return true; }
  catch (e) { if (st) st.textContent = e && e.code == 'declined' ? 'Download cancelled.' : e && e.code == 'extension_not_enabled' ? 'Zip downloads are switched off here. Save the project file, or copy files from the Code panel.' : e && e.code == 'too_large' ? 'That file is too large for this view.' : 'The download did not go through. Try again.'; return false; }
}
const README = (P, parts) => `# ${P.name}

Made with Epixo Editor for **${P.board.brand} ${P.board.name}** (${P.board.w} × ${P.board.h}${P.board.round ? ', round' : ''}).

${parts.map(p => '- ' + p).join('\n')}

## Using the LVGL C files
1. Copy \`ui/\` into your project (Arduino: next to your .ino; PlatformIO: into \`src/\`).
2. Use the included \`lv_conf.h\` or switch on the same Montserrat sizes in yours.${E.usedFaces(P).length ? ' The other fonts are the `ui_font_` files in `ui/`. Compile them with your project.' : ''}
3. Call \`ui_init()\` once your display and touch drivers run. \`ui_get_screen(i)\` returns screen *i*.

${E.actionGuide(P)}${E.usedFaces(P).length ? `## Fonts
${[...new Set(E.usedFaces(P).map(f => E.faceInfo(f.face)).map(f => f.n + ', ' + (f.own ? 'from your own font file. Check that its licence allows this use.' : f.by)))].map(x => '- ' + x).join('\n')}
${E.usedFaces(P).some(f => !E.faceInfo(f.face).own) ? '\nFonts with a copyright line above are free to use in your products under the SIL Open Font License 1.1 (https://openfontlicense.org). Keep the notes at the top of the font files.\n' : ''}` : ''}
## Verified by Epixo
The generator behind this export was checked on every template and a test project with every widget:
- C output compiles with \`-Wall -Wextra -Werror\` and renders pixel-identical to the editor on LVGL 8.4, 9.2, 9.4 and 9.6.
- LVGL XML loads in LVGL 9.4's XML engine and renders pixel-identical.
- ESPHome YAML passes \`esphome config\` (ESPHome 2026.12.2).
- MicroPython runs on lv_micropython (LVGL 9.3) and matches pixel for pixel, except the spinner, which the binding does not expose and Epixo draws as an arc. Fonts other than Montserrat need firmware with LVGL's font loader (\`lv.binfont_create_from_buffer\`); without it that text shows in Montserrat.
Board packs follow the official driver library examples but Epixo has not built them on every board. Test once on yours.
`;
async function buildZip(sel, st) {
  if (!window.JSZip) throw new Error('zip tool did not load');
  const P = S.p, z = new JSZip(), lv = S.lv, pk = E.packOf(P.board), parts = [];
  const files = new Map();
  for (const f of E.usedFaces(P)) { const b = await EpixoEngine.font(ENGINE, f.key); if (!b) throw new Error('the font ' + faceName(f.face) + ' did not download'); files.set(f.key, b); }
  const fontsTo = (dir, kind) => E.fontFiles(P, kind, k => files.get(k)).forEach(f => z.file(dir + f.name, f.data));
  const confT = async v => E.genLvConf(await asset(confTemplatePath(v)), P, {memKB: Math.max(64, E.memoryReport(P).lvMemKB)});
  if (sel.c) { z.file('ui/ui.c', E.genC(P, {lvgl: lv})); z.file('ui/ui.h', E.genH(P)); fontsTo('ui/', 'c'); try { z.file('ui/lv_conf.h', await confT(lv)); } catch (e) {} parts.push('`ui/` LVGL C for ' + LVT.find(x => x[0] == lv)[1]); }
  if (sel.pack && pk) {
    const dir = 'platformio/';
    z.file(dir + 'platformio.ini', E.boardPlatformio(P, pk)); fontsTo(dir + 'src/', 'c');
    if (pk.kind == 'espanel') {
      z.file(dir + 'src/main.cpp', E.mainForPack(P, pk, 'ui')); z.file(dir + 'src/ui.c', E.genC(P, {lvgl: 8})); z.file(dir + 'src/ui.h', E.genH(P));
      for (const f of ['lvgl_v8_port.cpp', 'lvgl_v8_port.h', 'esp_panel_board_custom_conf.h', 'esp_panel_drivers_conf.h', 'esp_utils_conf.h']) z.file(dir + 'src/' + f, await asset('packs/espanel/' + f));
      z.file(dir + 'src/lv_conf.h', E.genLvConf(await asset('packs/espanel/lv_conf.h'), P, {}));
      if (P.board.chip != 'ESP32') z.file(dir + 'boards/' + pk.id + '.json', await asset('packs/espanel/boards/' + boardJsonFor(P.board) + '.json'));
      const ino = 'arduino/' + E.ident(P.name).toLowerCase() + '/';
      z.file(ino + E.ident(P.name).toLowerCase() + '.ino', E.mainForPack(P, pk, 'ui'));
      z.file(ino + 'ui.c', E.genC(P, {lvgl: 8})); z.file(ino + 'ui.h', E.genH(P)); fontsTo(ino, 'c');
      for (const f of ['lvgl_v8_port.cpp', 'lvgl_v8_port.h', 'esp_panel_board_custom_conf.h', 'esp_panel_drivers_conf.h', 'esp_utils_conf.h']) z.file(ino + f, await asset('packs/espanel/' + f));
      z.file(ino + 'esp_panel_board_supported_conf.h', (await asset('packs/espanel/esp_panel_board_supported_conf.h')).replace(/#define ESP_PANEL_BOARD_DEFAULT_USE_SUPPORTED\s+\(0\)/, '#define ESP_PANEL_BOARD_DEFAULT_USE_SUPPORTED   (1)').replace(new RegExp('^// #define ' + pk.id + '\\s*$', 'm'), '#define ' + pk.id));
      z.file(ino + 'lv_conf.h', E.genLvConf(await asset('packs/espanel/lv_conf.h'), P, {}).replace(/\/\/ #define LV_COLOR_16_SWAP \d/, '#define LV_COLOR_16_SWAP ' + (P.board.bus == 'spi' ? 1 : 0)));
      parts.push('`platformio/` and `arduino/` ready projects using Espressif ESP32_Display_Panel + LVGL 8.4');
    } else {
      z.file(dir + 'src/main.cpp', E.mainForPack(P, pk, 'ui')); z.file(dir + 'src/ui.c', E.genC(P, {lvgl: 9})); z.file(dir + 'src/ui.h', E.genH(P));
      z.file(dir + 'include/lv_conf.h', await confT(9));
      z.file(dir + 'boards/README.md', 'Clone the board definitions here:\n\n    git clone https://github.com/rzeldent/platformio-espressif32-sunton.git .\n');
      parts.push('`platformio/` ready project using esp32-smartdisplay + LVGL 9');
    }
  }
  if (sel.runtime) {
    const dir = 'live-mirror/';
    z.file(dir + 'src/epixo_rt.c', await asset('runtime/epixo_rt.c')); z.file(dir + 'src/epixo_rt.h', await asset('runtime/epixo_rt.h')); fontsTo(dir + 'src/', 'runtime');
    if (pk) {
      z.file(dir + 'platformio.ini', E.boardPlatformio(P, pk)); z.file(dir + 'src/main.cpp', E.mainForPack(P, pk, 'runtime'));
      const allFonts = Object.assign({}, P, {screens: [{widgets: E.FONTS.map(f => ({type: 'label', font: f}))}]});
      if (pk.kind == 'espanel') { for (const f of ['lvgl_v8_port.cpp', 'lvgl_v8_port.h', 'esp_panel_board_custom_conf.h', 'esp_panel_drivers_conf.h', 'esp_utils_conf.h']) z.file(dir + 'src/' + f, await asset('packs/espanel/' + f)); z.file(dir + 'src/lv_conf.h', E.genLvConf(await asset('packs/espanel/lv_conf.h'), allFonts, {memKB: 256})); if (P.board.chip != 'ESP32') z.file(dir + 'boards/' + pk.id + '.json', await asset('packs/espanel/boards/' + boardJsonFor(P.board) + '.json')); }
      else { z.file(dir + 'include/lv_conf.h', E.genLvConf(await asset('assets/lv_conf_v9.h'), allFonts, {memKB: 256})); z.file(dir + 'boards/README.md', 'Clone https://github.com/rzeldent/platformio-espressif32-sunton.git into this folder.\n'); }
      parts.push('`live-mirror/` Epixo runtime firmware for Live Mirror');
    } else parts.push('`live-mirror/src/` Epixo runtime source (add your display driver)');
  }
  if (sel.py) { z.file('micropython/ui.py', E.genPy(P)); fontsTo('micropython/', 'py'); parts.push('`micropython/ui.py` for lv_micropython' + (files.size ? ', with its `fonts/` folder' : '')); }
  if (sel.xml) { const xs = E.genXML(P); xs.forEach(x => z.file('xml/' + x.name + '.xml', x.xml)); z.file('xml/epixo_xml_init.c', E.genXMLLoader(P)); fontsTo('xml/', 'c'); parts.push('`xml/` LVGL XML screens' + (xs.skipped.length ? ' (without ' + xs.skipped.join(', ') + ')' : '')); }
  if (sel.yaml) { const y = E.genYAML(P); z.file('esphome/epixo_ui.yaml', y.yaml); y.files.forEach(f => z.file('esphome/' + f.name, f.bytes)); const gone = []; for (const id of new Set(E.usedFaces(P).map(f => f.face))) { const o = E.faceInfo(id); if (!o.own) continue; const f = await OWNDB.get(id); if (f) z.file('esphome/fonts/' + id + '.' + o.ext, f.bytes); else gone.push('`fonts/' + id + '.' + o.ext + '` (' + o.n + ')'); } parts.push('`esphome/epixo_ui.yaml`' + (y.skipped.length ? ' (charts left out)' : '') + (gone.length ? '. Add these font files yourself: ' + gone.join(', ') : '')); }
  if (sel.png) { for (let i = 0; i < P.screens.length; i++) { if (st) st.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>Rendering ' + P.screens[i].name; const b = await renderPNG(P.screens[i]); if (b) z.file('screens/' + (i + 1) + '-' + E.ident(P.screens[i].name).toLowerCase() + '.png', b); } parts.push('`screens/` PNG renders straight from LVGL'); }
  if (sel.json) { z.file('project.epixo.json', JSON.stringify(P, null, 2)); parts.push('`project.epixo.json` to reopen in Epixo'); }
  z.file('README.md', README(P, parts));
  return z.generateAsync({type: 'blob', compression: 'DEFLATE'});
}
function boardJsonFor(b) { return b.chip == 'ESP32-P4' ? 'BOARD_ESPRESSIF_ESP32_P4_FUNCTION_EV_BOARD' : b.chip == 'ESP32-C3' ? 'BOARD_ESPRESSIF_ESP32_C3_LCDKIT' : b.chip == 'ESP32' ? 'BOARD_M5STACK_M5CORE2' : 'BOARD_ESPRESSIF_ESP32_S3_LCD_EV_BOARD_2_V1_5'; }
const zipName = () => E.ident(S.p.name).toLowerCase() || 'epixo';
function openExport(preset) {
  const P = S.p, pk = E.packOf(P.board), er = DOC.filter(i => i.sev == 'error').length;
  const opts = [
    ['c', 'filec', 'LVGL code', 'C files for any project', true],
    ['pack', 'pkg', 'Board pack', pk ? 'Ready project for your board' : 'Not for this board yet', !!pk],
    ['runtime', 'bolt', 'Live Mirror', 'Firmware to see edits on your board', true],
    ['py', 'py', 'MicroPython', 'For lv_micropython', true],
    ['xml', 'xml', 'LVGL XML', 'For LVGL 9.4 and newer', true],
    ['yaml', 'house', 'ESPHome', 'For Home Assistant', true],
    ['png', 'image', 'Pictures', 'Every screen as PNG', engineState == 'on'],
    ['json', 'file', 'Project file', 'Open it in Epixo again', true]
  ];
  const sel = {c: 1, pack: !!pk, runtime: 0, py: 1, xml: 1, yaml: 1, png: engineState == 'on', json: 1};
  // "I build with" picks the parts each toolchain needs, and is remembered for next time.
  const FOR = [['arduino', 'Arduino', ['c', 'pack']], ['pio', 'PlatformIO', ['c', 'pack']], ['idf', 'ESP-IDF', ['c']], ['esphome', 'ESPHome', ['yaml', 'png']], ['mpy', 'MicroPython', ['py']], ['all', 'Everything', ['c', 'pack', 'py', 'xml', 'yaml', 'png']]];
  let forKey = ''; try { forKey = localStorage.getItem('epixo.exportFor') || ''; } catch (e) {}
  const usePreset = list => { Object.keys(sel).forEach(k => sel[k] = 0); list.forEach(k => sel[k] = k == 'pack' ? !!pk : k == 'png' ? engineState == 'on' : 1); sel.json = 1; };
  if (preset) usePreset(preset); else if (FOR.some(f => f[0] == forKey)) usePreset(FOR.find(f => f[0] == forKey)[2]);
  const m = modal(`<div class="sheet md"><div class="sheet-h"><div class="grow"><h2>Export</h2></div>${xBtn}</div>
    <div class="sheet-b"><div class="forbtns" role="group" aria-label="I build with">${FOR.map(f => `<button data-for="${f[0]}"${!preset && f[0] == forKey ? ' class="on"' : ''}>${f[1]}</button>`).join('')}</div>
    <div class="opts">${opts.map(([k, i, n, d, ok]) => `<label class="opt${sel[k] ? ' on' : ''}${ok ? '' : ' off'}"><input type="checkbox" data-o="${k}"${sel[k] ? ' checked' : ''}${ok ? '' : ' disabled'}>${ico(I[i])}<span class="grow"><b>${n}</b><small>${d}</small></span><span class="tick">${ico(I.ok)}</span></label>`).join('')}</div>
    <div class="frow" style="margin-top:14px"><span class="lbl">Code for</span><select class="fld" id="exLv" aria-label="LVGL version">${LVT.map(([v, n]) => `<option value="${v}"${S.lv == v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
    <button class="btn2 wide" id="exOther" style="margin-top:10px">Adafruit GFX, U8g2, TFT_eSPI and more</button></div>
    <div class="sheet-f"><div class="status" id="exst" role="status">${er ? `<button class="btn2" id="exDoc">${ico(I.doctor)}${er} to fix first</button>` : ''}</div><button class="x" id="verRep" title="What is tested" aria-label="What is tested">${ico(I.info)}</button><button class="primary" id="exZip">${ico(I.dl)}Download</button></div></div>`);
  const find = s => m.el.querySelector(s), st = find('#exst'), all = q => m.el.querySelectorAll(q);
  const show = () => all('[data-o]').forEach(c => { if (!c.disabled) { c.checked = !!sel[c.dataset.o]; c.closest('.opt').classList.toggle('on', c.checked); } });
  all('[data-o]').forEach(c => c.onchange = () => { sel[c.dataset.o] = c.checked ? 1 : 0; show(); all('[data-for]').forEach(x => x.classList.remove('on')); });
  all('[data-for]').forEach(b => b.onclick = () => {
    const f = FOR.find(x => x[0] == b.dataset.for); usePreset(f[2]); show();
    try { localStorage.setItem('epixo.exportFor', f[0]); } catch (e) {}
    all('[data-for]').forEach(x => x.classList.toggle('on', x == b));
  });
  find('#exLv').onchange = e => setLv(e.target.value);
  find('#exOther').onclick = () => { m.close(); screenCode(); };
  find('#exZip').onclick = async () => {
    st.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>Building files';
    try { await saveFile(zipName() + '-epixo.zip', await buildZip(sel, st), st); } catch (e) { st.textContent = 'Could not build the files (' + (e && e.message || e) + '). You can still copy them from the code panel.'; }
  };
  find('#verRep').onclick = () => { m.close(); openVerify(); };
  const ed = find('#exDoc'); if (ed) ed.onclick = () => { m.close(); setLeft('doctor'); };
}
function openProjectFile(f, st, m) {
  if (!f) return; const r = new FileReader();
  r.onload = () => { try { const p = migrate(JSON.parse(r.result)); if (!p) throw 0; p.pid = newPid(); cloudSave().then(() => switchTo(p)); m && m.close(); toast('Opened ' + (p.name || 'project')); } catch (x) { if (st) st.textContent = 'That file is not an Epixo project.'; } };
  r.readAsText(f);
}

function openVerify() {
  const rows = [['C, LVGL 8.4, 9.2, 9.4 and 9.6', '77 projects each', 'Same pixels as the editor'], ['LVGL XML, 9.4', '77 projects', 'Same pixels as the editor, pictures stay in C'], ['ESPHome', '77 projects', 'Accepted by ESPHome 2026.12.2'], ['MicroPython, 9.3', '77 projects', 'Same pixels on 76, spinner drawn as an arc'], ['Text size', '133 texts', 'Within 3.4%, exact with the engine']];
  modal(`<div class="sheet md"><div class="sheet-h"><div class="grow"><h2>What is tested</h2></div>${xBtn}</div><div class="sheet-b"><div class="road">
    <div style="overflow-x:auto"><table class="vt"><thead><tr><th>Output</th><th>Tested on</th><th>Result</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="road-i">${ico(I.chip)}<div><b>Test on your board first</b><small>Board packs and Live Mirror follow the official driver examples, but Epixo has not built them on every board yet.</small></div></div>
    <div class="road-i">${ico(I.screen)}<div><b>Displays</b><small>A blue tick is ready to use, checked against the maker's own page or an official driver. Green has checked pins and needs your display driver.</small></div></div>
  </div></div></div>`);
}

/* ---------------- projects ---------------- */
async function openProjects() {
  await capsReady;
  const cloud = CAP.db && CAP.uid;
  const m = modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>Projects</h2></div>${xBtn}</div>
    <div class="sheet-b"><div class="rows" id="plist"></div><div class="status" id="pst" role="status"></div></div>
    <div class="sheet-f"><label class="btn2" title="Import an Epixo project file">${ico(I.folder)}Import<input type="file" id="pOpen" accept=".json,application/json" hidden></label><button class="btn2" id="pFile" title="Save this project as a file you can import again">${ico(I.dl)}Save a file</button>${CAP.versions ? `<button class="btn2" id="pVer">${ico(I.undo)}Versions</button>` : ''}<span class="grow"></span><button class="primary" id="pNew">${ico(I.plus)}New</button></div></div>`);
  const list = m.el.querySelector('#plist'), st = m.el.querySelector('#pst'), when = t => t ? new Date(t).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}) : '';
  const draw = async () => {
    let docs = [];
    if (cloud) { try { const snap = await CAP.db.collection('data/users/' + CAP.uid).orderBy('updated', 'desc').limit(100).get(); docs = snap.docs.map(d => Object.assign({pid: d.id}, d.data())).filter(d => d.kind == 'epixo-project'); } catch (e) { st.textContent = 'Your saved projects could not be read right now.'; } }
    if (!docs.some(d => d.pid == S.p.pid)) docs.unshift({pid: S.p.pid, name: S.p.name, board: S.p.board.brand + ' ' + S.p.board.name, updated: S.p.updated});
    list.innerHTML = docs.map(d => `<div class="row two${d.pid == S.p.pid ? ' sel' : ''}" data-pid="${esc(d.pid)}" role="button" tabindex="0">${ico(I.screen)}<span class="nm"><b>${esc(d.name)}</b><small>${esc([d.team, d.board, when(d.updated)].filter(Boolean).join(' · '))}</small></span>${d.pid != S.p.pid && cloud && d.mine !== false ? `<button class="rb" data-del title="Delete" aria-label="Delete ${esc(d.name)}">${ico(I.trash)}</button>` : ''}</div>`).join('');
    list.querySelectorAll('[data-pid]').forEach(r => {
      const pid = r.dataset.pid;
      const open = async () => {
        if (pid == S.p.pid) { m.close(); return; }
        try { await openSaved(pid); m.close(); } catch (x) { st.textContent = 'That project could not be opened.'; }
      };
      r.addEventListener('click', e => { if (e.target.closest('[data-del]')) confirmSheet('Delete this project?', 'This cannot be undone.', 'Delete', async () => { try { await projectRef(pid).delete(); draw(); } catch (x) { st.textContent = 'It could not be deleted right now.'; } }); else open(); });
      r.addEventListener('keydown', e => { if (e.target == r) onEnter(open)(e); });
    });
  };
  draw();
  m.el.querySelector('#pNew').onclick = async () => { if (cloud) await cloudSave(); m.close(); setTimeout(() => openWelcome(true), 180); };
  if (CAP.versions) m.el.querySelector('#pVer').onclick = () => { m.close(); openVersions(); };
  m.el.querySelector('#pOpen').onchange = e => openProjectFile(e.target.files[0], st, m);
  m.el.querySelector('#pFile').onclick = () => saveFile(zipName() + '.epixo.json', JSON.stringify(S.p, null, 2), st);
}

// Earlier versions of the project, kept while it is saved. Opening one never loses the version it replaces.
async function openVersions() {
  await capsReady;
  if (!CAP.versions) { toast('Sign in to keep earlier versions of your projects.'); return; }
  if (sync.view) { toast('Only people who can edit this project see its versions.'); return; }
  await cloudSave();
  const pid = S.p.pid, m = modal(`<div class="sheet vers"><div class="sheet-h"><div class="grow"><h2>Versions</h2></div>${xBtn}</div><div class="sheet-b"><div class="vlist" role="listbox" aria-label="Versions"></div><div class="vshow"></div></div>
    <div class="sheet-f"><form class="vname"><input class="fld" name="name" maxlength="60" placeholder="Name this version" aria-label="Name this version" autocomplete="off"><button class="btn2">Keep</button></form><span class="status" role="status"></span><button class="btn2" id="vDel" disabled>Delete</button><button class="primary" id="vGo" disabled>Restore</button></div></div>`), f = q => m.el.querySelector(q), st = f('.status'), go = f('#vGo'), rm = f('#vDel');
  let list = [], on = null, p = null;
  const when = t => { const d = new Date(t * 1000), day = d.toDateString() == new Date().toDateString() ? 'Today' : d.toLocaleDateString(undefined, {day: 'numeric', month: 'short'}); return day + ', ' + d.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'}); };
  const show = async v => {
    on = v; p = null; go.disabled = rm.disabled = true; f('.vlist').querySelectorAll('[data-v]').forEach(b => { b.classList.toggle('sel', b.dataset.v == v.id); b.setAttribute('aria-selected', b.dataset.v == v.id); });
    f('.vshow').innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    try { const x = migrate(await CAP.versions.get(pid, v.id)); if (on != v || !x) return; p = x; const box = f('.vshow'); box.innerHTML = ''; go.disabled = rm.disabled = false; const s = x.screens.find(y => y.id == x.cur) || x.screens[0], b = await renderPNG(s, 0, x); if (on != v || !b) return; const img = new Image(); img.src = URL.createObjectURL(b); img.alt = s.name; img.onload = () => URL.revokeObjectURL(img.src); if (x.board.round) img.className = 'round'; box.replaceChildren(img); }
    catch (e) { if (on == v) f('.vshow').textContent = 'This version could not be opened.'; }
  };
  const load = async () => {
    try { list = await CAP.versions.list(pid); } catch (e) { list = []; if (e.status != 404) st.textContent = 'Versions could not be read right now.'; }
    f('.vlist').innerHTML = list.map(v => `<button class="row two" role="option" data-v="${esc(v.id)}">${ico(v.name ? I.lock : I.undo)}<span class="nm"><b>${esc(v.name || when(v.at))}</b><small>${esc([v.name && when(v.at), v.by, v.screens > 1 && v.screens + ' screens'].filter(Boolean).join(' · '))}</small></span></button>`).join('') || '<p class="note">Epixo keeps a version every ten minutes while you work.</p>';
    f('.vlist').querySelectorAll('[data-v]').forEach(b => b.onclick = () => show(list.find(v => v.id == b.dataset.v)));
    if (list.length) show(list[0]); else { on = p = null; go.disabled = rm.disabled = true; f('.vshow').textContent = ''; }
  };
  await load();
  f('.vname').onsubmit = async e => { e.preventDefault(); const name = e.target.name.value.trim(); if (!name) return; try { await CAP.versions.add(pid, name); e.target.reset(); st.textContent = ''; await load(); } catch (x) { st.textContent = x.message || 'It could not be kept.'; } };
  rm.onclick = async () => { try { await CAP.versions.remove(pid, on.id); await load(); } catch (x) { st.textContent = 'It could not be deleted right now.'; } };
  go.onclick = () => { const text = 'Restored ' + (on.name || when(on.at)) + '. Undo brings back what you had.'; p.pid = pid; m.close(); applyRemote(p, {rev: sync.rev, text}); setSync({...sync, dirty: true, keep: true}); save(); };
}

function openPalette() {
  const c = (i, n, run, k, more) => ({i: I[i], n, run, k, more: more || ''});
  const cmds = [
    c(S.mode == 'preview' ? 'stop' : 'play', S.mode == 'preview' ? 'Stop' : 'Try it', () => setMode(S.mode == 'preview' ? 'design' : 'preview'), 'P', 'preview run'), c('dl', 'Export', () => openExport(), '', 'download code zip'), c('code', S.code ? 'Hide code' : 'Show code', toggleCode, '⌘/'),
    c('chip', 'Change display', openBoards, '', 'board size'), c('folder', 'Projects', openProjects, '', 'open file save'), c('undo', 'Versions', openVersions, '', 'history backup restore earlier'), c('plus', 'New project', () => openWelcome(true)), c('screens', 'New screen', newScreen),
    c('spark', 'Change this screen with AI', () => setAsk('edit'), '/'), c('spark', 'Design a new screen with AI', () => setAsk('new')), c('image', 'Build from a sketch or photo', openAI, '', 'ai picture'), c('pencil', 'Draw a picture or animation', () => openStudio(), '', 'studio paint pixel frames'), c('play', 'Import a GIF or video', pickFilm, '', 'studio animation frames'), c('code', 'Code for other display libraries', screenCode, '', 'adafruit gfx u8g2 tft_espi gxepd2 circuitpython flipper lovyangfx export'),
    c('doctor', 'Design Doctor', () => setLeft('doctor'), '', 'check problems'), c('wand', 'Fix everything', fixAll, '', 'doctor'), c('tpl', 'Library', () => { S.library = true; setLeft('templates'); }, '', 'saved parts components team'), ...(S.sel ? [c('tpl', 'Save to library', saveToLibrary, '', 'component reuse')] : []), c('usb', 'Device', () => setLeft('device'), '', 'live mirror usb firmware'),
    c('undo', 'Undo', undo, '⌘Z'), c('redo', 'Redo', redo, '⇧⌘Z'), c('all', 'Select all', selectAll, '⌘A'), c('grid', S.grid ? 'Hide grid' : 'Show grid', toggleGrid, 'G', 'snap'), c('eye', dots ? 'Hide real pixels' : 'Show real pixels', toggleDots, '', 'sharp blur display'), c('cornersOut', 'Fit to view', fit, '⇧1', 'zoom'), c('sidebar', 'Focus', toggleFocus, '\\', 'hide panels'), c('camera', 'Save as picture', screenshot, '', 'screenshot png'),
    ...S.p.screens.map(s => c('screen', 'Go to ' + s.name, () => goScreen(s.id))),
    ...Object.entries(E.TYPES).map(([k, v]) => ({i: v.i, n: 'Add ' + v.n, run: () => addWidget(k), more: 'widget ' + k})),
    ...Object.entries(E.TPL).map(([k, v]) => c('tpl', v.n + ' template', () => useTemplate(k))),
    ...['', ...Object.keys(S.p.fonts || {}), ...Object.keys(E.FACES)].map(k => ({i: E.TYPES.label.i, n: faceName(k) + ' font', run: () => setFont(k), more: 'text typeface letters'})),
    ...E.THEMES.map(t => c('palette', t.n + ' theme', () => applyTheme(t), '', 'colour')),
    c('light', 'Light appearance', () => setTheme('light')), c('dark', 'Dark appearance', () => setTheme('dark'), '', 'night'), c('auto', 'Automatic appearance', () => setTheme('auto')), c('keys', 'Shortcuts', openKeys, '?', 'help'), c('house', 'Welcome tour', () => openWelcome(false), '', 'help'), c('sealed', 'What is tested', openVerify, '', 'help verified')];
  let idx = 0, list = cmds;
  const m = modal(`<div class="sheet pal"><label class="search">${ico(I.search)}<input id="pq" placeholder="Search everything" aria-label="Search everything" autocomplete="off"></label><ul id="pl"></ul></div>`);
  const inp = m.el.querySelector('#pq'), ul = m.el.querySelector('#pl');
  const run = () => { const x = list[idx]; if (!x) return; m.close(); setTimeout(x.run, 10); };
  const draw = () => { const q = inp.value.toLowerCase().trim(); list = cmds.filter(x => !q || q.split(/\s+/).every(p => (x.n + ' ' + x.more).toLowerCase().includes(p))); idx = clamp(idx, 0, Math.max(0, list.length - 1));
    ul.innerHTML = list.map((x, i) => `<li class="${i == idx ? 'on' : ''}" data-i="${i}">${ico(x.i)}<b>${esc(x.n)}</b>${x.k ? `<kbd>${keys(x.k)}</kbd>` : ''}</li>`).join('') || `<div class="empty">${ico(I.search)}Nothing found</div>`;
    ul.querySelectorAll('[data-i]').forEach(li => li.onclick = () => { idx = +li.dataset.i; run(); }); const on = ul.querySelector('.on'); if (on) on.scrollIntoView({block: 'nearest'}); };
  inp.addEventListener('input', () => { idx = 0; draw(); });
  inp.addEventListener('keydown', e => { if (e.key == 'ArrowDown') { idx++; draw(); e.preventDefault(); } if (e.key == 'ArrowUp') { idx--; draw(); e.preventDefault(); } if (e.key == 'Enter') run(); });
  draw(); inp.focus();
}
const KEYS = [['Search everything', '⌘K'], ['Ask AI', '/'], ['Try it', 'P'], ['Code', '⌘/'], ['Undo', '⌘Z'], ['Redo', '⇧⌘Z'], ['Copy, paste', '⌘C  ⌘V'], ['Duplicate', '⌘D'], ['Copy, paste style', '⌥⌘C  ⌥⌘V'], ['Edit text', 'Enter'], ['Select more', '⇧ click'], ['Select all', '⌘A'], ['Front, back', ']  ['], ['Group, ungroup', '⌘G  ⇧⌘G'], ['Move by 1 or 10', '←  ⇧←'], ['Move freely', '⌥ drag'], ['Grid', 'G'], ['Pan', 'Space drag'], ['Zoom', '⌘ scroll'], ['Fit to view', '⇧1'], ['Focus', '\\']];
function openKeys() { modal(`<div class="sheet md"><div class="sheet-h"><div class="grow"><h2>Shortcuts</h2></div>${xBtn}</div><div class="sheet-b"><div class="keys">${KEYS.map(([n, k]) => `<div>${n}<span>${k.split('  ').map(x => `<kbd>${keys(x)}</kbd>`).join(' ')}</span></div>`).join('')}</div></div></div>`); }
async function screenshot() {
  if (engineState != 'on') { toast('Screenshots need the LVGL engine.'); return; }
  const b = await renderPNG(cur()); if (!b) return;
  const ok = await saveFile(E.ident(cur().name).toLowerCase() + '.png', b, null);
  if (ok) toast('Saved ' + cur().name + ' as PNG');
}
let toastT;
function toast(t) { document.querySelectorAll('.toast').forEach(x => x.remove()); const el = h(`<div class="toast" role="status">${esc(t)}</div>`); document.body.appendChild(el); clearTimeout(toastT); toastT = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2600); }

/* ---------------- welcome for first-time makers ---------------- */
const POPULAR = [['waveshare-esp32-s3-touch-lcd-4-3', 'A roomy 4.3 inch touch panel.'], ['sunton-cyd-esp32-2432s028r', 'The Cheap Yellow Display. A great first board.'], ['waveshare-esp32-s3-touch-amoled-1-75', 'A bright round AMOLED, like a watch.'], ['waveshare-1-47inch-lcd-module', 'A small colour display for any microcontroller.'], ['generic-0-96-inch-oled', 'The tiny OLED found in most kits.'], ['waveshare-4-2inch-e-paper', 'E-paper that keeps its picture without power.'], ['waveshare-7inch-dsi-lcd-c', 'A 7 inch touch display for a Raspberry Pi.'], ['waveshare-7inch-1080x1080-lcd', 'A large round HDMI display.']];
const seenWelcome = () => { try { return !!localStorage.getItem('epixo.welcomed'); } catch (e) { return true; } };
const markWelcome = () => { try { localStorage.setItem('epixo.welcomed', '1'); } catch (e) {} };
function openWelcome(newProject) {
  let step = 0, board = S.p.board;
  const m = modal(`<div class="sheet welcome"><div class="wh"></div><div class="wb sheet-b"></div><div class="wf"></div></div>`, () => { markWelcome(); });
  const wh = m.el.querySelector('.wh'), wb = m.el.querySelector('.wb'), wf = m.el.querySelector('.wf');
  const start = (key, prompt) => {
    m.close();
    const p = E.blank(board); p.pid = newPid();
    if (key) { p.name = E.TPL[key].n; p.cur = E.addTemplate(p, key, board.w, board.h, board.round)[0].id; } else { p.name = 'My first screen'; p.cur = E.mkScreen(p, 'Home').id; }
    if (S.p.screens.some(s => s.widgets.length)) cloudSave();
    switchTo(p); requestAnimationFrame(flashFrame);
    if (prompt) { AI.mode = 'new'; renderAskMode(); askIn.value = prompt; askGo.disabled = false; askForm.requestSubmit(); }
    else if (!newProject) setTimeout(() => coach(0), 700);
  };
  const draw = () => {
    const dots = `<div class="stepdots"><i${step ? '' : ' class="on"'}></i><i${step ? ' class="on"' : ''}></i></div>`;
    if (step == 0) {
      wh.innerHTML = `<img class="ico" src="assets/epixo-mark.webp" alt=""><h2>${newProject ? 'New project' : 'Welcome to Epixo'}</h2><p>Which display do you have?</p>`;
      wb.innerHTML = `<div class="choices">${POPULAR.map(([id, d]) => { const b = E.BOARDS.find(x => x.id == id); return b ? `<button class="choice${board.id == id ? ' on' : ''}" data-b="${id}" title="${d}">${boardShape(b, 48)}<b>${esc(b.name)}</b><small>${esc(b.size)} · ${b.w} × ${b.h}</small></button>` : ''; }).join('')}</div>`;
      wf.innerHTML = `${dots}<button class="btn2" id="wOther">All displays</button><button class="primary" id="wNext">Continue</button>`;
      wb.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { board = E.withRotation(E.BOARDS.find(b => b.id == x.dataset.b), 0); step = 1; draw(); });
      wf.querySelector('#wOther').onclick = () => { m.close(); openBoards(); };
      wf.querySelector('#wNext').onclick = () => { step = 1; draw(); };
    } else {
      wh.innerHTML = `<h2>How do you want to start?</h2>`;
      wb.innerHTML = `<form class="ask" id="wAsk"><span class="spark">${ico(I.spark)}</span><input id="wQ" placeholder="Describe your screen" aria-label="Describe your screen" autocomplete="off"><button class="send" aria-label="Build with AI">${ico(I.send)}</button></form>
        <div class="choices"><button class="choice" data-k=""><div class="mini">${ico(I.plus)}</div><b>Blank</b></button>${Object.entries(E.TPL).map(([k, v]) => `<button class="choice" data-k="${k}" title="${v.d}"><div class="mini" data-w="${k}"></div><b>${v.n}</b></button>`).join('')}</div>`;
      wf.innerHTML = `${dots}<button class="btn2" id="wBack">Back</button>`;
      const jobs = [];
      wb.querySelectorAll('[data-w]').forEach(el => { const prev = S.p.board; S.p.board = board; const [tmp, scr] = templatePreview(el.dataset.w, board); jobs.push([miniCanvas(el), tmp, scr]); S.p.board = prev; });
      const prev = S.p.board; S.p.board = board; paintThumbs(jobs).finally(() => { S.p.board = prev; }); S.p.board = prev;
      wb.querySelectorAll('[data-k]').forEach(x => x.onclick = () => start(x.dataset.k || null));
      wb.querySelector('#wAsk').onsubmit = e => { e.preventDefault(); const q = wb.querySelector('#wQ').value.trim(); if (q) start(null, q); else wb.querySelector('#wQ').focus(); };
      wf.querySelector('#wBack').onclick = () => { step = 0; draw(); };
    }
  };
  draw();
}
const TIPS = [
  ['#leftPanel', 'Add', 'Drag a widget onto the screen, or tap it.', 'right'],
  ['#ask', 'Ask', 'Say what to change, like “make the buttons bigger”.', 'up'],
  ['#playBtn', 'Try', 'Tap through your screens, just like on the device.', 'down']
];
function coach(i) {
  document.querySelectorAll('.tipcard').forEach(x => x.remove());
  const t = TIPS[i]; if (!t || innerWidth <= 900) return;
  const target = $(t[0]).getBoundingClientRect(), el = h(`<div class="tipcard" role="dialog" aria-label="${esc(t[1])}"><b>${esc(t[1])}</b><p>${esc(t[2])}</p><div class="tf"><span>${i + 1} of ${TIPS.length}</span><button class="primary">${i < TIPS.length - 1 ? 'Next' : 'Got it'}</button></div></div>`);
  $('#app').appendChild(el);
  const r = el.getBoundingClientRect();
  const pos = t[3] == 'right' ? {left: target.right + 12, top: target.top + 40} : t[3] == 'up' ? {left: target.left + target.width / 2 - r.width / 2, top: target.top - r.height - 12} : {left: target.right - r.width, top: target.bottom + 12};
  el.style.left = clamp(pos.left, 12, innerWidth - r.width - 12) + 'px'; el.style.top = clamp(pos.top, 12, innerHeight - r.height - 12) + 'px';
  el.querySelector('button').onclick = () => coach(i + 1);
}

/* ---------------- canvas gestures ---------------- */
// Space or the middle button pans; two fingers pinch to zoom and drag to pan on touch screens.
let panKey = false, pan = null;
const touches = new Map();
document.addEventListener('keydown', e => { if (e.code == 'Space' && !e.repeat && !/input|textarea|select/i.test(e.target.tagName) && !$('#modalRoot').children.length) { panKey = true; vp.style.cursor = 'grab'; e.preventDefault(); } });
document.addEventListener('keyup', e => { if (e.code == 'Space') { panKey = false; vp.style.cursor = ''; } });
vp.addEventListener('pointerdown', e => {
  if (e.pointerType == 'touch') {
    touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (touches.size == 2) { e.stopPropagation(); if (drag) { onUp(); } const [a, b] = [...touches.values()]; pan = {pinch: Math.hypot(a.x - b.x, a.y - b.y), z: S.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2}; }
    else if (!e.target.closest('#frame')) pan = {x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop};
    return;
  }
  if (!(panKey || e.button == 1)) return;
  e.preventDefault(); e.stopPropagation(); vp.setPointerCapture(e.pointerId); vp.style.cursor = 'grabbing';
  pan = {x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop};
}, true);
vp.addEventListener('pointermove', e => {
  if (e.pointerType == 'touch' && touches.has(e.pointerId)) touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (!pan) return;
  if (pan.pinch && touches.size == 2) {
    const [a, b] = [...touches.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    setZoom(pan.z * Math.hypot(a.x - b.x, a.y - b.y) / pan.pinch, {x: mx, y: my});
    vp.scrollLeft -= mx - pan.mx; vp.scrollTop -= my - pan.my; pan.mx = mx; pan.my = my; return;
  }
  if (pan.x != null) { vp.scrollLeft = pan.sl - (e.clientX - pan.x); vp.scrollTop = pan.st - (e.clientY - pan.y); }
}, true);
const endPan = e => { touches.delete(e.pointerId); if (pan && (!pan.pinch || touches.size < 2)) { pan = null; vp.style.cursor = panKey ? 'grab' : ''; } };
vp.addEventListener('pointerup', endPan, true); vp.addEventListener('pointercancel', endPan, true);

/* ---------------- appearance and focus ---------------- */
function themeMode() { try { return localStorage.getItem('epixo.theme') || 'auto'; } catch (e) { return 'auto'; } }
function renderThemeBtn() { const m = themeMode(), b = $('#themeBtn'); b.innerHTML = ico(I[m]); b.title = 'Appearance: ' + ({auto: 'automatic', light: 'light', dark: 'dark'})[m]; }
function setTheme(m) {
  try { m == 'auto' ? localStorage.removeItem('epixo.theme') : localStorage.setItem('epixo.theme', m); } catch (e) {}
  if (m == 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = m;
  renderThemeBtn(); toast(({auto: 'Follows your system', light: 'Light', dark: 'Dark'})[m]);
}
$('#themeBtn').onclick = () => setTheme(({auto: 'light', light: 'dark', dark: 'auto'})[themeMode()]);
function toggleFocus() {
  const on = $('#app').classList.toggle('focus');
  $('#focusBtn').classList.toggle('on', on);
  if (S.lastFit) fit(); else applyZoom();
}

/* ---------------- mobile ---------------- */
const markMob = m => { S.mob = m; document.querySelectorAll('#mobilebar button').forEach(b => b.classList.toggle('on', b.dataset.m == m)); };
function closeMob() { if (!isMob()) return; markMob(null); $('#leftPanel').classList.remove('open'); $('#rightPanel').classList.remove('open'); }
function openMob(m) {
  const right = m == 'design'; markMob(m);
  $('#rightPanel').classList.toggle('open', right); $('#leftPanel').classList.toggle('open', !right);
  if (right) renderInspector(); else { S.left = m; renderLeft(); renderOverlay(); }
}
$('#mobilebar').addEventListener('click', e => {
  const b = e.target.closest('button'), m = b && b.dataset.m; if (!m) return;
  if (m == 'code') { closeMob(); toggleCode(); } else if (S.mob == m) closeMob(); else openMob(m);
});
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeMob);

/* ---------------- wiring ---------------- */
$('#leftTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t == S.left && !$('#app').classList.contains('lclosed')) togglePanel(); else setLeft(b.dataset.t); });
$('#pname').addEventListener('change', e => { push(); S.p.name = e.target.value.trim() || 'Untitled UI'; save(); renderHeader(); });
$('#saveState').onclick = openProjects;
$('#boardChip').onclick = openBoards; $('#aiBtn').onclick = openAI; $('#exportBtn').onclick = () => openExport(); $('#palBtn').onclick = openPalette; $('#keysBtn').onclick = openKeys; $('#gridBtn').onclick = toggleGrid;
$('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo; $('#codeBtn').onclick = toggleCode; $('#shotBtn').onclick = screenshot;
$('#playBtn').onclick = () => setMode(S.mode == 'preview' ? 'design' : 'preview'); $('#exitPrev').onclick = () => setMode('design');
$('#zoomIn').onclick = () => setZoom(S.zoom * 1.25); $('#zoomOut').onclick = () => setZoom(S.zoom / 1.25); $('#zoomV').onclick = fit; $('#focusBtn').onclick = toggleFocus;
vp.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(S.zoom * Math.exp(-clamp(e.deltaY, -40, 40) * .012), {x: e.clientX, y: e.clientY}); } }, {passive: false});
vp.addEventListener('pointerdown', e => { if (S.mode != 'design' || e.target.closest('#frame') || e.button) return; endTyping(); if (e.pointerType == 'touch') pick([]); else selectBox(e); });
addEventListener('resize', () => { if (S.lastFit) fit(); });
document.addEventListener('keydown', e => {
  const typing = /^(input|textarea|select)$/i.test(e.target.tagName || '') || e.target.isContentEditable, mod = e.metaKey || e.ctrlKey, key = e.key.toLowerCase();
  if ($('#modalRoot').children.length || closePop) return;
  if (mod && key == 'k') { e.preventDefault(); openPalette(); return; }
  if (typing) return;
  const onButton = e.target.closest && e.target.closest('button,a,[role=button]');
  const design = S.mode == 'design', run = fn => { e.preventDefault(); fn(); };
  if (mod) {
    if (e.altKey) { if (design && e.code == 'KeyC') run(copyStyle); else if (design && e.code == 'KeyV') run(pasteStyle); return; }
    const act = {z: e.shiftKey ? redo : undo, y: redo, '/': toggleCode, '=': () => setZoom(S.zoom * 1.25), '+': () => setZoom(S.zoom * 1.25), '-': () => setZoom(S.zoom / 1.25), s: () => cloudSave().then(() => toast(sync.rev && !sync.dirty ? 'Saved to your account' : 'Saved in this browser'))}[key]
      || (design && {g: S.sel && (e.shiftKey ? unbunch : bunch), d: S.sel && dup, c: S.sel && copy, x: S.sel && (() => { copy(); del(); }), v: S.clip && (() => paste()), a: selectAll}[key]);
    if (act) run(act);
    return;
  }
  if (e.shiftKey && (e.key == '!' || e.code == 'Digit1')) { run(fit); return; }
  if (e.key == '?') { run(openKeys); return; }
  if (e.key == 'Escape') { if (!design) setMode('design'); else if (S.sel) pick([]); return; }
  const plain = {p: () => setMode(design ? 'preview' : 'design'), g: toggleGrid, '\\': toggleFocus, '/': () => askIn.focus()}[key];
  if (plain) { run(plain); return; }
  const ws = selWs(); if (!ws.length || !design) return;
  if (key == 'enter' && !onButton && ws.length == 1 && 'text' in ws[0] && !ws[0].locked) { run(() => inlineEdit(ws[0])); return; }
  if (key == 'delete' || key == 'backspace') { run(del); return; }
  if (key == ']' || key == '[') { run(() => order(key == ']')); return; }
  const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key], free = ws.filter(w => !w.locked);
  if (d && free.length) { e.preventDefault(); const k = e.shiftKey ? 10 : 1; if (!e.repeat) push(); const hold = E.holdPages(cur()); free.forEach(w => { w.x = clamp(w.x + d[0] * k, -w.w + 4, BW() - 4); w.y = clamp(w.y + d[1] * k, -w.h + 4, BH() - 4); }); hold(); redraw(free); renderOverlay(); liveInspector(); liveSync(); save(); queueCode(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) cloudSave(); });

window.EpixoApp = {
  E, project: () => S.p, watch: fn => watchers.push(fn), view: () => ({screen: S.p.cur, selected: S.sel}),
  applyRemote, openSaved, sync: () => sync, synced: (rev, dirty = false) => setSync({rev, dirty}), busy: () => !!drag || !!clash || !!ovl.querySelector('.inline-edit'),
  toast, modal, xBtn, esc, cloudSave, newPid, save: () => { setSync({...sync, dirty: true}); return cloudSave(); }, engineOn: () => engineState == 'on',
  async png(scr) { for (let i = 0; i < 100 && engineState == 'loading'; i++) await new Promise(r => setTimeout(r, 100)); return engineState == 'on' ? renderPNG(scr, 1280) : null; },
  async open(p, msg) {
    await capsReady; p = migrate(p); if (!p) return false;
    if (p.pid != S.p.pid) await cloudSave();
    switchTo(p); if (msg) toast(msg); return true;
  }
};
S.p = load(); S.lv = S.p.lvgl || 9; loadSync();
DOC = E.doctor(S.p, measure);
try { S.grid = !!localStorage.getItem('epixo.grid'); } catch (e) {}
$('#gridBtn').classList.toggle('on', S.grid);
renderThemeBtn(); renderAll();
requestAnimationFrame(fit);
startEngine();
// First visit: a short welcome. Skipped when the page opens a project by link, when an AI app drives the editor,
// and for signed-in makers who already have projects, even on a new device.
addEventListener('load', () => setTimeout(async () => {
  if (seenWelcome() || /[?&](open|remix|link|template|board|new)=/.test(location.search) || document.querySelector('script[src="live.js"]')) return;
  await capsReady;
  if (CAP.db && CAP.uid && CAP.uid != 'local') { try { if ((await CAP.db.collection('data/users/' + CAP.uid).limit(1).get()).docs.length) { markWelcome(); return; } } catch (e) {} }
  if (!$('#modalRoot').children.length) openWelcome(false);
}, 400));
})();
