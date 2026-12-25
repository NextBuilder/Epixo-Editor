/* Epixo studio: draw pictures, build animations frame by frame, and bring in photos, GIFs and videos.
   It loads the first time someone opens it. The sums are in pixels.js, and app.js gives it the shared windows and menus. */
window.EpixoStudio = H => {
'use strict';
const {E, I, ico, esc, h, modal, menu, toast, xBtn, saveFile, popup} = H, P = window.EpixoPixels;
const R = Math.round, clamp = E.clamp, calm = matchMedia('(prefers-reduced-motion:reduce)');
const T = {
  pencil: '<path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"/>',
  erase: '<path d="M225,80.4,183.6,39a24,24,0,0,0-33.94,0L31,157.66a24,24,0,0,0,0,33.94l30.06,30.06A8,8,0,0,0,66.74,224H216a8,8,0,0,0,0-16h-84.7L225,114.34A24,24,0,0,0,225,80.4ZM108.68,208H70.05L42.33,180.28a8,8,0,0,1,0-11.31L96,115.31,148.69,168Zm105-105L160,156.69,107.31,104,161,50.34a8,8,0,0,1,11.32,0l41.38,41.38a8,8,0,0,1,0,11.31Z"/>',
  fill: '<path d="M234.53,139.07a8,8,0,0,0,3.13-13.24L122.17,10.34a8,8,0,0,0-11.31,0L70.25,51,45.65,26.34A8,8,0,0,0,34.34,37.66l24.6,24.6L15,106.17a24,24,0,0,0,0,33.94L99.89,225a24,24,0,0,0,33.94,0l78.49-78.49Zm-32.19-5.24-79.83,79.83a8,8,0,0,1-11.31,0L26.34,128.8a8,8,0,0,1,0-11.31L70.25,73.57l29.12,29.12a28,28,0,1,0,11.31-11.32L81.57,62.26l35-34.95L217.19,128l-11.72,3.9A8.09,8.09,0,0,0,202.34,133.83Zm-86.83-26.31,0,0a13.26,13.26,0,1,1-.05.06S115.51,107.53,115.51,107.52Zm123.15,56a8,8,0,0,0-13.32,0C223.57,166.23,208,190.09,208,208a24,24,0,0,0,48,0C256,190.09,240.43,166.23,238.66,163.56ZM232,216a8,8,0,0,1-8-8c0-6.8,4-16.32,8-24.08,4,7.76,8,17.34,8,24.08A8,8,0,0,1,232,216Z"/>',
  dropper: '<path d="M224,67.3a35.79,35.79,0,0,0-11.26-25.66c-14-13.28-36.72-12.78-50.62,1.13L142.8,62.2a24,24,0,0,0-33.14.77l-9,9a16,16,0,0,0,0,22.64l2,2.06-51,51a39.75,39.75,0,0,0-10.53,38l-8,18.41A13.68,13.68,0,0,0,36,219.3a15.92,15.92,0,0,0,17.71,3.35L71.23,215a39.89,39.89,0,0,0,37.06-10.75l51-51,2.06,2.06a16,16,0,0,0,22.62,0l9-9a24,24,0,0,0,.74-33.18l19.75-19.87A35.75,35.75,0,0,0,224,67.3ZM97,193a24,24,0,0,1-24,6,8,8,0,0,0-5.55.31l-18.1,7.91L57,189.41a8,8,0,0,0,.25-5.75A23.88,23.88,0,0,1,63,159l51-51,33.94,34ZM202.13,82l-25.37,25.52a8,8,0,0,0,0,11.3l4.89,4.89a8,8,0,0,1,0,11.32l-9,9L112,83.26l9-9a8,8,0,0,1,11.31,0l4.89,4.89a8,8,0,0,0,11.33,0l24.94-25.09c7.81-7.82,20.5-8.18,28.29-.81a20,20,0,0,1,.39,28.7Z"/>',
  select: '<path d="M152,40a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h32A8,8,0,0,1,152,40Zm-8,168H112a8,8,0,0,0,0,16h32a8,8,0,0,0,0-16ZM208,32H184a8,8,0,0,0,0,16h24V72a8,8,0,0,0,16,0V48A16,16,0,0,0,208,32Zm8,72a8,8,0,0,0-8,8v32a8,8,0,0,0,16,0V112A8,8,0,0,0,216,104Zm0,72a8,8,0,0,0-8,8v24H184a8,8,0,0,0,0,16h24a16,16,0,0,0,16-16V184A8,8,0,0,0,216,176ZM40,152a8,8,0,0,0,8-8V112a8,8,0,0,0-16,0v32A8,8,0,0,0,40,152Zm32,56H48V184a8,8,0,0,0-16,0v24a16,16,0,0,0,16,16H72a8,8,0,0,0,0-16ZM72,32H48A16,16,0,0,0,32,48V72a8,8,0,0,0,16,0V48H72a8,8,0,0,0,0-16Z"/>',
  line: '<path d="M214.64,41.36a32,32,0,0,0-50.2,38.89L80.25,164.44a32.06,32.06,0,0,0-38.89,4.94h0a32,32,0,1,0,50.2,6.37l84.19-84.19a32,32,0,0,0,38.89-50.2Zm-139.33,162a16,16,0,0,1-22.64-22.64h0a16,16,0,0,1,22.63,0h0A16,16,0,0,1,75.31,203.33Zm128-128a16,16,0,1,1,0-22.63A16,16,0,0,1,203.33,75.3Z"/>',
  rect: '<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,160H40V56H216V200Z"/>',
  oval: '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Z"/>',
  poly: '<path d="M230.64,49.36a32,32,0,0,0-45.26,0h0a31.9,31.9,0,0,0-5.16,6.76L152,48.42A32,32,0,0,0,97.37,25.36h0a32.06,32.06,0,0,0-5.76,37.41L57.67,93.32a32.05,32.05,0,0,0-40.31,4.05h0a32,32,0,0,0,42.89,47.41l70,51.36a32,32,0,1,0,47.57-14.69l27.39-77.59q1.38.12,2.76.12a32,32,0,0,0,22.63-54.62Zm-122-12.69h0a16,16,0,1,1,0,22.64A16,16,0,0,1,108.68,36.67Zm-80,94.65a16,16,0,0,1,0-22.64h0a16,16,0,1,1,0,22.64Zm142.65,88a16,16,0,0,1-22.63-22.63h0a16,16,0,1,1,22.63,22.63Zm-8.55-43.18a32,32,0,0,0-23,7.08l-70-51.36a32.17,32.17,0,0,0-1.34-26.65l33.95-30.55a32,32,0,0,0,45.47-10.81L176,71.56a32,32,0,0,0,14.12,27Zm56.56-92.84A16,16,0,1,1,196.7,60.68h0a16,16,0,0,1,22.63,22.63Z"/>',
  text: '<path d="M208,56V88a8,8,0,0,1-16,0V64H136V192h24a8,8,0,0,1,0,16H96a8,8,0,0,1,0-16h24V64H64V88a8,8,0,0,1-16,0V56a8,8,0,0,1,8-8H200A8,8,0,0,1,208,56Z"/>',
  move: '<path d="M90.34,61.66a8,8,0,0,1,0-11.32l32-32a8,8,0,0,1,11.32,0l32,32a8,8,0,0,1-11.32,11.32L136,43.31V96a8,8,0,0,1-16,0V43.31L101.66,61.66A8,8,0,0,1,90.34,61.66Zm64,132.68L136,212.69V160a8,8,0,0,0-16,0v52.69l-18.34-18.35a8,8,0,0,0-11.32,11.32l32,32a8,8,0,0,0,11.32,0l32-32a8,8,0,0,0-11.32-11.32Zm83.32-72-32-32a8,8,0,0,0-11.32,11.32L212.69,120H160a8,8,0,0,0,0,16h52.69l-18.35,18.34a8,8,0,0,0,11.32,11.32l32-32A8,8,0,0,0,237.66,122.34ZM43.31,136H96a8,8,0,0,0,0-16H43.31l18.35-18.34A8,8,0,0,0,50.34,90.34l-32,32a8,8,0,0,0,0,11.32l32,32a8,8,0,0,0,11.32-11.32Z"/>',
  hand: '<path d="M188,48a27.75,27.75,0,0,0-12,2.71V44a28,28,0,0,0-54.65-8.6A28,28,0,0,0,80,60v64l-3.82-6.13a28,28,0,0,0-48.6,27.82c16,33.77,28.93,57.72,43.72,72.69C86.24,233.54,103.2,240,128,240a88.1,88.1,0,0,0,88-88V76A28,28,0,0,0,188,48Zm12,104a72.08,72.08,0,0,1-72,72c-20.38,0-33.51-4.88-45.33-16.85C69.44,193.74,57.26,171,41.9,138.58a6.36,6.36,0,0,0-.3-.58,12,12,0,0,1,20.79-12,1.76,1.76,0,0,0,.14.23l18.67,30A8,8,0,0,0,96,152V60a12,12,0,0,1,24,0v60a8,8,0,0,0,16,0V44a12,12,0,0,1,24,0v76a8,8,0,0,0,16,0V76a12,12,0,0,1,24,0Z"/>',
  pause: '<path d="M200,32H160a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm0,176H160V48h40ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Zm0,176H56V48H96Z"/>',
  prev: '<path d="M199.81,34a16,16,0,0,0-16.24.43L64,109.23V40a8,8,0,0,0-16,0V216a8,8,0,0,0,16,0V146.77l119.57,74.78A15.95,15.95,0,0,0,208,208.12V47.88A15.86,15.86,0,0,0,199.81,34ZM192,208,64.16,128,192,48.07Z"/>',
  next: '<path d="M200,32a8,8,0,0,0-8,8v69.23L72.43,34.45A15.95,15.95,0,0,0,48,47.88V208.12a16,16,0,0,0,24.43,13.43L192,146.77V216a8,8,0,0,0,16,0V40A8,8,0,0,0,200,32ZM64,207.93V48.05l127.84,80Z"/>',
  film: '<path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,88h80v80H40Zm96-16V56h32V72Zm-16,0H88V56h32Zm0,112v16H88V184Zm16,0h32v16H136Zm0-16V88h80v80Zm80-96H184V56h32ZM72,56V72H40V56ZM40,184H72v16H40Zm176,16H184V184h32v16Z"/>',
  tune: '<path d="M64,105V40a8,8,0,0,0-16,0v65a32,32,0,0,0,0,62v49a8,8,0,0,0,16,0V167a32,32,0,0,0,0-62Zm-8,47a16,16,0,1,1,16-16A16,16,0,0,1,56,152Zm80-95V40a8,8,0,0,0-16,0V57a32,32,0,0,0,0,62v97a8,8,0,0,0,16,0V119a32,32,0,0,0,0-62Zm-8,47a16,16,0,1,1,16-16A16,16,0,0,1,128,104Zm104,64a32.06,32.06,0,0,0-24-31V40a8,8,0,0,0-16,0v97a32,32,0,0,0,0,62v17a8,8,0,0,0,16,0V199A32.06,32.06,0,0,0,232,168Zm-32,16a16,16,0,1,1,16-16A16,16,0,0,1,200,184Z"/>',
  fliph: '<path d="M107.18,24.33a15.86,15.86,0,0,0-17.92,9.45l-.06.14-64,159.93A16,16,0,0,0,40,216h64a16,16,0,0,0,16-16V40A15.85,15.85,0,0,0,107.18,24.33ZM104,200H40l.06-.15L104,40Zm126.77-6.15-64-159.93-.06-.14A16,16,0,0,0,136,40V200a16,16,0,0,0,16,16h64a16,16,0,0,0,14.78-22.15ZM152,200V40l63.93,159.84.06.15Z"/>',
  flipv: '<path d="M56,120H216a16,16,0,0,0,6.23-30.74l-.14-.06-159.93-64A16,16,0,0,0,40,40v64A16,16,0,0,0,56,120Zm0-80,.15.06L216,104H56l0-64Zm160,96H56a16,16,0,0,0-16,16v64a16,16,0,0,0,22.15,14.78l159.93-64,.14-.06A16,16,0,0,0,216,136ZM56.15,215.93,56,216V152H216Z"/>',
  turnr: '<path d="M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1,0-16H211.4L184.81,71.64l-.25-.24a80,80,0,1,0-1.67,114.78,8,8,0,0,1,11,11.63A95.44,95.44,0,0,1,128,224h-1.32A96,96,0,1,1,195.75,60L224,85.8V56a8,8,0,1,1,16,0Z"/>',
  turnl: '<path d="M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,1,0,71.43,71.39a3.07,3.07,0,0,1-.26.25L44.59,96H72a8,8,0,0,1,0,16H24a8,8,0,0,1-8-8V56a8,8,0,0,1,16,0V85.8L60.25,60A96,96,0,0,1,224,128Z"/>',
  crop: '<path d="M240,192a8,8,0,0,1-8,8H200v32a8,8,0,0,1-16,0V200H64a8,8,0,0,1-8-8V72H24a8,8,0,0,1,0-16H56V24a8,8,0,0,1,16,0V184H232A8,8,0,0,1,240,192ZM96,72h88v88a8,8,0,0,0,16,0V64a8,8,0,0,0-8-8H96a8,8,0,0,0,0,16Z"/>',
  merge: '<path d="M12,111l112,64a8,8,0,0,0,7.94,0l112-64a8,8,0,0,0,0-13.9l-112-64a8,8,0,0,0-7.94,0l-112,64A8,8,0,0,0,12,111ZM128,49.21,223.87,104,128,158.79,32.13,104ZM246.94,140A8,8,0,0,1,244,151L132,215a8,8,0,0,1-7.94,0L12,151A8,8,0,0,1,20,137.05l108,61.74,108-61.74A8,8,0,0,1,246.94,140Z"/>',
  up: '<path d="M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0ZM93.66,77.66,120,51.31V144a8,8,0,0,0,16,0V51.31l26.34,26.35a8,8,0,0,0,11.32-11.32l-40-40a8,8,0,0,0-11.32,0l-40,40A8,8,0,0,0,93.66,77.66Z"/>',
  size: '<path d="M136,112H48a8,8,0,0,0-8,8v88a8,8,0,0,0,8,8h88a8,8,0,0,0,8-8V120A8,8,0,0,0,136,112Zm-8,88H56V128h72Zm88-16v16a16,16,0,0,1-16,16H176a8,8,0,0,1,0-16h24V184a8,8,0,0,1,16,0Zm0-72v32a8,8,0,0,1-16,0V112a8,8,0,0,1,16,0Zm0-56V72a8,8,0,0,1-16,0V56H184a8,8,0,0,1,0-16h16A16,16,0,0,1,216,56Zm-64-8a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h32A8,8,0,0,1,152,48ZM40,80V56A16,16,0,0,1,56,40H72a8,8,0,0,1,0,16H56V80a8,8,0,0,1-16,0Z"/>',
  cut: '<path d="M157.73,113.13A8,8,0,0,1,159.82,102L227.48,55.7a8,8,0,0,1,9,13.21l-67.67,46.3a7.92,7.92,0,0,1-4.51,1.4A8,8,0,0,1,157.73,113.13Zm80.87,85.09a8,8,0,0,1-11.12,2.08L136,137.7,93.49,166.78a36,36,0,1,1-9-13.19L121.83,128,84.44,102.41a35.86,35.86,0,1,1,9-13.19l143,97.87A8,8,0,0,1,238.6,198.22ZM80,180a20,20,0,1,0-5.86,14.14A19.85,19.85,0,0,0,80,180ZM74.14,90.13a20,20,0,1,0-28.28,0A19.85,19.85,0,0,0,74.14,90.13Z"/>',
  onion: '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm8,16.37a86.4,86.4,0,0,1,16,3V212.67a86.4,86.4,0,0,1-16,3Zm32,9.26a87.81,87.81,0,0,1,16,10.54V195.83a87.81,87.81,0,0,1-16,10.54ZM40,128a88.11,88.11,0,0,1,80-87.63V215.63A88.11,88.11,0,0,1,40,128Zm160,50.54V77.46a87.82,87.82,0,0,1,0,101.08Z"/>',
  code: '<path d="M181.66,146.34a8,8,0,0,1,0,11.32l-24,24a8,8,0,0,1-11.32-11.32L164.69,152l-18.35-18.34a8,8,0,0,1,11.32-11.32Zm-72-24a8,8,0,0,0-11.32,0l-24,24a8,8,0,0,0,0,11.32l24,24a8,8,0,0,0,11.32-11.32L91.31,152l18.35-18.34A8,8,0,0,0,109.66,122.34ZM216,88V216a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V40A16,16,0,0,1,56,24h96a8,8,0,0,1,5.66,2.34l56,56A8,8,0,0,1,216,88Zm-56-8h28.69L160,51.31Zm40,136V96H152a8,8,0,0,1-8-8V40H56V216H200Z"/>',
  drag: '<path d="M104,60A12,12,0,1,1,92,48,12,12,0,0,1,104,60Zm60,12a12,12,0,1,0-12-12A12,12,0,0,0,164,72ZM92,116a12,12,0,1,0,12,12A12,12,0,0,0,92,116Zm72,0a12,12,0,1,0,12,12A12,12,0,0,0,164,116ZM92,184a12,12,0,1,0,12,12A12,12,0,0,0,92,184Zm72,0a12,12,0,1,0,12,12A12,12,0,0,0,164,184Z"/>',
  repeat: '<path d="M24,128A72.08,72.08,0,0,1,96,56H204.69L194.34,45.66a8,8,0,0,1,11.32-11.32l24,24a8,8,0,0,1,0,11.32l-24,24a8,8,0,0,1-11.32-11.32L204.69,72H96a56.06,56.06,0,0,0-56,56,8,8,0,0,1-16,0Zm200-8a8,8,0,0,0-8,8,56.06,56.06,0,0,1-56,56H51.31l10.35-10.34a8,8,0,0,0-11.32-11.32l-24,24a8,8,0,0,0,0,11.32l24,24a8,8,0,0,0,11.32-11.32L51.31,200H160a72.08,72.08,0,0,0,72-72A8,8,0,0,0,224,120Z"/>',
  stamp: '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216ZM80,108a12,12,0,1,1,12,12A12,12,0,0,1,80,108Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,176,108Zm-1.07,48c-10.29,17.79-27.4,28-46.93,28s-36.63-10.2-46.92-28a8,8,0,1,1,13.84-8c7.47,12.91,19.21,20,33.08,20s25.61-7.1,33.07-20a8,8,0,0,1,13.86,8Z"/>',
  swap: '<path d="M213.66,181.66l-32,32a8,8,0,0,1-11.32-11.32L188.69,184H48a8,8,0,0,1,0-16H188.69l-18.35-18.34a8,8,0,0,1,11.32-11.32l32,32A8,8,0,0,1,213.66,181.66Zm-139.32-64a8,8,0,0,0,11.32-11.32L67.31,88H208a8,8,0,0,0,0-16H67.31L85.66,53.66A8,8,0,0,0,74.34,42.34l-32,32a8,8,0,0,0,0,11.32Z"/>'
};
const SWATCHES = ['#000000', '#FFFFFF', '#8E8E93', '#48484A', '#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#32ADE6', '#007AFF', '#5856D6', '#AF52DE', '#FF2D55', '#A2845E', '#1C1C1E'];
const TOOLS = [['pencil', 'pencil', 'Pencil', 'B'], ['erase', 'erase', 'Eraser', 'E'], ['fill', 'fill', 'Fill', 'G'], ['line', 'line', 'Line', 'L'], ['rect', 'rect', 'Rectangle', 'R'], ['oval', 'oval', 'Oval', 'O'], ['poly', 'poly', 'Polygon', 'P'], ['text', 'text', 'Text', 'T'], ['stamp', 'stamp', 'Icon', 'K'], ['select', 'select', 'Select', 'M'], ['move', 'move', 'Move layer', 'V'], ['dropper', 'dropper', 'Pick a colour', 'I'], ['hand', 'hand', 'Pan', 'H']];
const SHAPED = {line: 1, rect: 1, oval: 1, poly: 1}, PAINTS = {pencil: 1, erase: 1, fill: 1, text: 1, stamp: 1, ...SHAPED};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctxOf = c => c.getContext('2d', {willReadFrequently: true});
const VIEWS = new WeakMap(); let pixelNo = 0;
// Each set of pixels gets one canvas and one number, so nothing is drawn twice.
function viewOf(px, w, h) { let v = VIEWS.get(px); if (!v) { const c = canvas(w, h); c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); VIEWS.set(px, v = {c, id: ++pixelNo}); } return v; }
const pack = raw => 'CompressionStream' in window ? new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer().then(b => new Uint8Array(b)) : E.deflate(raw);
const png = async (px, w, h) => E.encodePNG(px, w, h, pack);
const pngURL = async (px, w, h) => 'data:image/png;base64,' + E.bytesb64(await png(px, w, h));
const num = (v, a, z, or) => { v = parseFloat(v); return isFinite(v) ? clamp(R(v), a, z) : or; };
const MOST = 1 << 22; // the most pixels one picture file may hold, all frames together
const roomFor = (w, h) => clamp(Math.floor(MOST / (w * h)), 1, P.LIMITS.frames);
const range = (id, lab, min, max, val, unit = '') => `<div class="frow"><span class="lbl">${lab}</span><div class="rangef"><input type="range" id="${id}" min="${min}" max="${max}" value="${val}" data-u="${unit}" style="--p:${(val - min) / (max - min) * 100}%" aria-label="${lab}"><span>${val}${unit}</span></div></div>`;
const pickF = (id, lab, list, val) => `<div class="frow"><span class="lbl">${lab}</span><select class="fld" id="${id}" aria-label="${lab}">${list.map(([v, n]) => `<option value="${v}"${v == val ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
const tog = (id, lab, on) => `<div class="frow"><span class="lbl">${lab}</span><button class="toggle${on ? ' on' : ''}" id="${id}" role="switch" aria-checked="${!!on}" aria-label="${lab}"></button></div>`;
const numF = (id, lab, val, min, max) => `<label class="num"><span>${lab}</span><input class="fld" type="number" id="${id}" value="${val}" min="${min}" max="${max}" aria-label="${lab}"></label>`;
function wireRanges(root, fn) { root.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', () => { r.nextElementSibling.textContent = r.value + r.dataset.u; r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'); fn && fn(r.id, +r.value); })); }
function wireToggles(root, fn) { root.querySelectorAll('.toggle').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); fn(b.id, on); }); }

let fontsP = null;
const pixelFonts = () => fontsP = fontsP || H.file('fonts.json').then(JSON.parse).catch(e => { fontsP = null; throw e; });

/* ---------------- the studio ---------------- */
// o: {name, doc, still, board, bg, save(result), fresh}
function open(o) {
  const st = {doc: o.doc, f: 0, l: o.doc.layers.length - 1, tool: 'pencil', color: o.ink || '#000000', color2: '#FFFFFF', blend: false, opacity: 100, size: 1, tip: 'round', smooth: !o.pixelArt, pattern: 'solid', solid: true, radius: 0, from: 0, sweep: 360, mx: false, my: false, tol: 10, all: false, onion: false, grid: true,
    sel: null, z: 1, ox: 0, oy: 0, undo: [], redo: [], playing: false, picked: new Set([0]), text: {value: 'Text', font: 'px:9x18B', size: 24, align: 'left', at: null}, changed: !!o.fresh, float: null, pts: []};
  const limited = P.paletteFor(o.board), fixed = limited ? P.PALETTES[limited][1] : null;
  if (fixed && !fixed.includes(st.color)) st.color = fixed[0];
  const root = document.querySelector('#modalRoot'), back = document.activeElement;
  const el = h(`<div class="studio" role="dialog" aria-modal="true" aria-label="Studio" tabindex="-1">
    <header class="st-top"><button class="tbtn" data-a="cancel" title="Close" aria-label="Close">${ico(I.close)}</button><b class="st-name">${esc(o.name)}</b><button class="btn2 st-size" data-a="size" title="Change the size"></button><span class="grow"></span>
      <button class="tbtn" data-a="undo" title="Undo (⌘Z)" aria-label="Undo">${ico(I.undo)}</button><button class="tbtn" data-a="redo" title="Redo (⇧⌘Z)" aria-label="Redo">${ico(I.redo)}</button><span class="sep hide-m"></span>
      <button class="tbtn" data-a="import" title="Import a picture, GIF or video" aria-label="Import">${ico(T.up)}<span class="hide-m">Import</span></button><button class="tbtn" data-a="adjust" title="Adjust colours" aria-label="Adjust">${ico(T.tune)}<span class="hide-m">Adjust</span></button><button class="tbtn" data-a="code" title="Code for your display" aria-label="Code">${ico(I.code)}<span class="hide-m">Code</span></button><button class="tbtn" data-a="export" title="Export" aria-label="Export">${ico(I.dl)}<span class="hide-m">Export</span></button>
      <button class="primary" data-a="done">Done</button></header>
    <nav class="st-tools" aria-label="Tools">${TOOLS.map(([k, i, n, key]) => `<button data-tool="${k}" title="${n} (${key})" aria-label="${n}">${ico(T[i])}</button>`).join('')}</nav>
    <main class="st-view"><canvas aria-label="Drawing"></canvas><div class="st-zoom"><button class="tbtn" data-a="out" title="Zoom out (−)" aria-label="Zoom out">${ico('<path d="M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z"/>')}</button><button class="zoomv" data-a="fit" title="Fit to view (0)"></button><button class="tbtn" data-a="in" title="Zoom in (+)" aria-label="Zoom in">${ico(I.plus)}</button><button class="tbtn" data-a="grid" title="Grid (#)" aria-label="Grid">${ico(I.grid)}</button><button class="tbtn st-more" data-a="panel" title="Colours and layers" aria-label="Colours and layers">${ico(I.palette)}</button></div></main>
    <aside class="st-side"><button class="x st-shut" data-a="panel" aria-label="Close">${ico(I.close)}</button><div class="st-col"></div><div class="st-opts"></div><div class="st-sel"></div><div class="st-layers"></div></aside>
    <footer class="st-time"><div class="st-play"><button class="tbtn" data-a="prev" title="Previous frame (,)" aria-label="Previous frame">${ico(T.prev)}</button><button class="tbtn st-go" data-a="play" title="Play (Enter)" aria-label="Play"></button><button class="tbtn" data-a="next" title="Next frame (.)" aria-label="Next frame">${ico(T.next)}</button></div><div class="st-strip" role="listbox" aria-label="Frames" aria-multiselectable="true"></div><div class="st-rate"></div></footer>
    <input type="file" class="st-file" accept="image/*,video/*,.bmp" multiple hidden></div>`);
  root.appendChild(el); el.focus({preventScroll: true});
  const q = s => el.querySelector(s), cv = q('.st-view canvas'), g = cv.getContext('2d'), view = q('.st-view');
  const layer = () => st.doc.layers[st.l], px = () => P.cel(st.doc, st.f, layer().id);
  let raf = 0, live = null, closed = false, playT = 0;
  const paintSoon = () => { if (!raf) raf = requestAnimationFrame(draw); };

  /* ---- changes ---- */
  function commit(doc, more = {}) {
    if (doc === st.doc) return;
    st.undo.push({doc: st.doc, f: st.f, l: st.l, sel: st.sel}); if (st.undo.length > 120) st.undo.shift(); st.redo = []; st.changed = true;
    st.doc = doc; Object.assign(st, more); tidy(); live = null; refresh();
  }
  function tidy() { st.f = clamp(st.f, 0, st.doc.frames.length - 1); st.l = clamp(st.l, 0, st.doc.layers.length - 1); st.picked = new Set([...st.picked].filter(i => i < st.doc.frames.length)); if (!st.picked.has(st.f)) st.picked = new Set([st.f]); }
  function step(from, to) { const s = from.pop(); if (!s) return; to.push({doc: st.doc, f: st.f, l: st.l, sel: st.sel}); Object.assign(st, s); st.float = null; st.pts = []; live = null; tidy(); refresh(); }
  const setCel = (px2, doc = st.doc) => { const d = P.copy(doc); d.frames[st.f].cels[layer().id] = px2; return d; };
  function usable() { const l = layer(); if (l.locked) { toast('This layer is locked'); return false; } if (l.hidden) { toast('This layer is hidden'); return false; } return true; }

  /* ---- drawing the view ---- */
  const stamp = i => st.doc.layers.map(l => { const c = st.doc.frames[i].cels[l.id]; return !c || l.hidden ? '' : viewOf(c, st.doc.w, st.doc.h).id + ':' + l.opacity; }).join();
  function lay(c, i, top) { const x = c.getContext('2d'); for (const l of st.doc.layers) { const p = top && l === layer() ? top : st.doc.frames[i].cels[l.id]; if (!p || l.hidden) continue; x.globalAlpha = l.opacity / 100; x.drawImage(viewOf(p, st.doc.w, st.doc.h).c, 0, 0); } x.globalAlpha = 1; return c; }
  const frameView = (i, top) => lay(canvas(st.doc.w, st.doc.h), i, top);
  function tinted(i, colour) { const c = frameView(i), x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .55; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height); return c; }
  let checks = null;
  function draw() {
    raf = 0; if (closed) return;
    const dpr = devicePixelRatio || 1, W = view.clientWidth, Hh = view.clientHeight, {w, h: hh} = st.doc, z = st.z;
    if (cv.width != R(W * dpr) || cv.height != R(Hh * dpr)) { cv.width = R(W * dpr); cv.height = R(Hh * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh); g.imageSmoothingEnabled = false;
    if (!checks) { const c = canvas(16, 16), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#E9EAEE'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); checks = g.createPattern(c, 'repeat'); }
    g.save(); g.shadowColor = 'rgba(18,22,33,.18)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = '#fff'; g.fillRect(st.ox, st.oy, w * z, hh * z); g.restore();
    g.save(); g.translate(st.ox, st.oy); g.fillStyle = checks; g.fillRect(0, 0, w * z, hh * z); g.restore();
    const put = (c, a) => { g.globalAlpha = a; g.drawImage(c, st.ox, st.oy, w * z, hh * z); g.globalAlpha = 1; };
    if (st.onion && !st.playing) { if (st.f > 0) put(tinted(st.f - 1, '#FF3B30'), .35); if (st.f < st.doc.frames.length - 1) put(tinted(st.f + 1, '#0A84FF'), .25); }
    put(frameView(st.f, live), 1);
    if (st.grid && z >= 6 && !st.playing) { g.strokeStyle = 'rgba(120,126,140,.28)'; g.lineWidth = 1; g.beginPath(); for (let x = Math.max(0, Math.floor(-st.ox / z)); x <= w && st.ox + x * z <= W; x++) { const p = R(st.ox + x * z) + .5; g.moveTo(p, Math.max(0, st.oy)); g.lineTo(p, Math.min(Hh, st.oy + hh * z)); } for (let y = Math.max(0, Math.floor(-st.oy / z)); y <= hh && st.oy + y * z <= Hh; y++) { const p = R(st.oy + y * z) + .5; g.moveTo(Math.max(0, st.ox), p); g.lineTo(Math.min(W, st.ox + w * z), p); } g.stroke(); }
    if (st.playing) return;
    if (st.mx || st.my) { g.strokeStyle = '#0A84FF'; g.setLineDash([4, 4]); g.beginPath(); if (st.mx) { g.moveTo(st.ox + w * z / 2, st.oy); g.lineTo(st.ox + w * z / 2, st.oy + hh * z); } if (st.my) { g.moveTo(st.ox, st.oy + hh * z / 2); g.lineTo(st.ox + w * z, st.oy + hh * z / 2); } g.stroke(); g.setLineDash([]); }
    const box = st.tool == 'text' && st.text.at ? {...st.text.at, w: st.text.w, h: st.text.h} : st.sel;
    if (box) { const [x, y, a, b] = [st.ox + box.x * z, st.oy + box.y * z, box.w * z, box.h * z]; g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.strokeRect(x, y, a, b); g.strokeStyle = '#0A6CFF'; g.setLineDash([5, 4]); g.strokeRect(x, y, a, b); g.setLineDash([]); if (st.tool == 'select') for (const [i, j] of CORNERS) { g.fillStyle = '#fff'; g.fillRect(x + a * i - 4, y + b * j - 4, 8, 8); g.strokeRect(x + a * i - 4, y + b * j - 4, 8, 8); } }
    if (st.pts.length) { g.fillStyle = '#0A6CFF'; for (let i = 0; i < st.pts.length; i += 2) { g.beginPath(); g.arc(st.ox + (st.pts[i] + .5) * z, st.oy + (st.pts[i + 1] + .5) * z, 4, 0, 7); g.fill(); } }
    if (st.at && 'pencil erase'.includes(st.tool) && !drag) { const o = Math.floor(st.size / 2); g.strokeStyle = 'rgba(10,108,255,.9)'; g.lineWidth = 1; g.strokeRect(st.ox + (st.at.x - o) * z + .5, st.oy + (st.at.y - o) * z + .5, st.size * z - 1, st.size * z - 1); }
  }
  const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]];
  function fit() { const W = view.clientWidth, Hh = view.clientHeight, {w, h: hh} = st.doc, k = Math.min((W - 48) / w, (Hh - 72) / hh); st.z = k >= 1 ? Math.min(64, Math.floor(k)) : k; st.ox = R((W - w * st.z) / 2); st.oy = R((Hh - hh * st.z) / 2); st.fitted = true; zoomed(); }
  function zoomed() { q('.st-zoom .zoomv').textContent = R(st.z * 100) + '%'; paintSoon(); }
  function zoom(k, x = view.clientWidth / 2, y = view.clientHeight / 2) { const z = clamp(st.z * k, .1, 64), n = z > 2 && k != 1 ? (k > 1 ? Math.ceil(z) : Math.floor(z)) : z; st.ox = x - (x - st.ox) * n / st.z; st.oy = y - (y - st.oy) * n / st.z; st.z = n; st.fitted = false; zoomed(); }

  /* ---- tools ---- */
  let drag = null; const fingers = new Map(); let pinch = null, pan = false;
  const at = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left - st.ox) / st.z, y = (e.clientY - b.top - st.oy) / st.z; return {x: Math.floor(x), y: Math.floor(y), fx: x, fy: y}; };
  const paintOpts = (erase, line) => ({color: st.color, to: st.blend && SHAPED[st.tool] && st.tool != 'line' ? st.color2 : null, line, opacity: st.opacity, erase, pattern: st.pattern, clip: st.sel});
  const marked = (mask, erase, line, base = px()) => P.paint(base, st.doc.w, st.doc.h, st.mx || st.my ? P.mirrored(mask, st.doc.w, st.doc.h, st.mx, st.my) : mask, paintOpts(erase, line));
  const brush = () => ({size: st.size, tip: st.tip, smooth: st.smooth && st.size > 1 && st.tip == 'round'});
  function shapeMask(a, b, e) {
    let {x: x0, y: y0} = a, {x: x1, y: y1} = b; const {w, h: hh} = st.doc, t = st.tool;
    if (e.shiftKey) { if (t == 'line') { const an = Math.round(Math.atan2(y1 - y0, x1 - x0) / (Math.PI / 12)) * Math.PI / 12, l = Math.hypot(x1 - x0, y1 - y0); x1 = R(x0 + Math.cos(an) * l); y1 = R(y0 + Math.sin(an) * l); } else { const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); x1 = x0 + m * (x1 < x0 ? -1 : 1); y1 = y0 + m * (y1 < y0 ? -1 : 1); } }
    if (e.altKey) { x0 = 2 * x0 - x1; y0 = 2 * y0 - y1; }
    const opt = {fill: st.solid, size: st.size, smooth: st.smooth, radius: st.radius, from: st.from, sweep: st.sweep};
    return [t == 'line' ? P.stroke(new Float32Array(w * hh), w, hh, x0, y0, x1, y1, brush()) : t == 'rect' ? P.rectMask(w, hh, x0, y0, x1, y1, opt) : P.ellipseMask(w, hh, x0, y0, x1, y1, opt), [x0, y0, x1, y1]];
  }
  function endPoly(keep) { if (keep && st.pts.length >= 4 && usable()) { const xs = st.pts.filter((_, i) => !(i % 2)), ys = st.pts.filter((_, i) => i % 2), m = P.polyMask(st.doc.w, st.doc.h, st.pts, {fill: st.solid, size: st.size, tip: st.tip, smooth: st.smooth}), p = marked(m, false, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); st.pts = []; commit(setCel(p)); } else { st.pts = []; live = null; paintSoon(); } }
  const inSel = p => st.sel && p.x >= st.sel.x && p.y >= st.sel.y && p.x < st.sel.x + st.sel.w && p.y < st.sel.y + st.sel.h;
  const corner = e => { if (!st.sel || st.tool != 'select') return -1; const b = cv.getBoundingClientRect(); return CORNERS.findIndex(([i, j]) => Math.hypot(e.clientX - b.left - st.ox - (st.sel.x + st.sel.w * i) * st.z, e.clientY - b.top - st.oy - (st.sel.y + st.sel.h * j) * st.z) < (e.pointerType == 'touch' ? 20 : 9)); };
  // The part being moved, and what was under it. Moving it again puts back what it covered.
  function lifted() {
    const s = st.sel, now = px(); if (st.float && st.float.after === now) return st.float;
    const {w, h: hh} = st.doc, m = P.rectMask(w, hh, s.x, s.y, s.x + s.w - 1, s.y + s.h - 1, {fill: true});
    return {base: P.paint(now, w, hh, m, {erase: true}), piece: P.crop(now, w, hh, s.x, s.y, s.w, s.h), w: s.w, h: s.h};
  }
  const dropped = (fl, s) => P.place(fl.base, st.doc.w, st.doc.h, s.w == fl.w && s.h == fl.h ? fl.piece : E.sizeTo(fl.piece, fl.w, fl.h, s.w, s.h, !st.smooth), s.w, s.h, s.x, s.y);
  function landed(fl, s) { const p = dropped(fl, s); st.float = {...fl, after: p}; commit(setCel(p), {sel: s}); }
  function floatIn(piece, w, h2) { if (!usable()) return; const s = {x: R((st.doc.w - w) / 2), y: R((st.doc.h - h2) / 2), w, h: h2}; setTool('select'); landed({base: px(), piece, w, h: h2}, s); }
  function move(e, p) {
    const d = drag; d.moved = true;
    if (d.kind == 'pan') { st.ox = d.ox + e.clientX - d.cx; st.oy = d.oy + e.clientY - d.cy; st.fitted = false; paintSoon(); return; }
    if (d.kind == 'brush') { const a = e.shiftKey && d.start ? d.start : d.last; if (e.shiftKey) { d.mask.fill(0); P.stroke(d.mask, st.doc.w, st.doc.h, a.x, a.y, p.x, p.y, brush()); } else for (const c of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const n = at(c); P.stroke(d.mask, st.doc.w, st.doc.h, d.last.x, d.last.y, n.x, n.y, brush()); d.last = n; } d.dirty = true; if (!d.raf) d.raf = requestAnimationFrame(() => { d.raf = 0; if (drag === d) { live = marked(d.mask, d.erase); paintSoon(); } }); }
    if (d.kind == 'shape') { const [m, line] = shapeMask(d.start, p, e); d.mask = m; d.line = line; live = marked(m, d.erase, line); paintSoon(); }
    if (d.kind == 'select') { const {w, h: hh} = st.doc, x0 = clamp(Math.min(d.start.x, p.x), 0, w), y0 = clamp(Math.min(d.start.y, p.y), 0, hh), x1 = clamp(Math.max(d.start.x, p.x) + 1, 0, w), y1 = clamp(Math.max(d.start.y, p.y) + 1, 0, hh); st.sel = x1 > x0 && y1 > y0 ? {x: x0, y: y0, w: x1 - x0, h: y1 - y0} : null; paintSoon(); }
    if (d.kind == 'float') { let s = {...d.sel}; if (d.corner < 0) { s.x += p.x - d.start.x; s.y += p.y - d.start.y; } else { const [i, j] = CORNERS[d.corner], ax = d.sel.x + d.sel.w * (1 - i), ay = d.sel.y + d.sel.h * (1 - j); let w = Math.max(1, i ? R(p.fx) - ax : ax - R(p.fx)), hh = Math.max(1, j ? R(p.fy) - ay : ay - R(p.fy)); if (e.shiftKey) { const k = Math.max(w / d.sel.w, hh / d.sel.h); w = Math.max(1, R(d.sel.w * k)); hh = Math.max(1, R(d.sel.h * k)); } w = Math.min(w, 2048); hh = Math.min(hh, 2048); s = {x: i ? ax : ax - w, y: j ? ay : ay - hh, w, h: hh}; } d.to = s; live = dropped(d.fl, s); const keep = st.sel; st.sel = s; draw(); st.sel = keep; }
    if (d.kind == 'layer') { live = P.shift(d.px, st.doc.w, st.doc.h, d.dx = p.x - d.start.x, d.dy = p.y - d.start.y); paintSoon(); }
    if (d.kind == 'text') { st.text.at = {x: d.at.x + p.x - d.start.x, y: d.at.y + p.y - d.start.y}; textLive(); }
    if (d.kind == 'pick') pickAt(p);
  }
  function pickAt(p) { if (p.x < 0 || p.y < 0 || p.x >= st.doc.w || p.y >= st.doc.h) return; const d = P.flatten(st.doc, st.f), i = (p.y * st.doc.w + p.x) * 4; if (d[i + 3]) { st.color = P.hex(d[i], d[i + 1], d[i + 2]); renderColour(); } }
  function down(e) {
    fingers.set(e.pointerId, e); if (fingers.size == 2) { drag = null; live = null; const [a, b] = [...fingers.values()]; pinch = {d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2}; paintSoon(); return; }
    if (st.playing) stop(); cv.setPointerCapture(e.pointerId); el.focus({preventScroll: true});
    const p = at(e), t = st.tool, right = e.button == 2;
    if (e.button == 1 || pan || t == 'hand') { drag = {kind: 'pan', ox: st.ox, oy: st.oy, cx: e.clientX, cy: e.clientY}; cv.style.cursor = 'grabbing'; return; }
    if (t == 'dropper' || (e.altKey && (t == 'pencil' || t == 'fill'))) { drag = {kind: 'pick'}; pickAt(p); return; }
    if (t == 'select') { const c = corner(e); if (c >= 0 || inSel(p)) { if (!usable()) return; drag = {kind: 'float', corner: c, start: p, sel: st.sel, fl: lifted()}; } else { st.sel = null; st.float = null; drag = {kind: 'select', start: p}; renderSel(); paintSoon(); } return; }
    if (t == 'text') { if (st.text.at) drag = {kind: 'text', start: p, at: st.text.at}; return; }
    if (t == 'stamp') { iconPicker(); return; }
    if (!usable()) return;
    if (t == 'move') { drag = {kind: 'layer', start: p, px: px(), dx: 0, dy: 0}; return; }
    if (t == 'fill') { if (p.x < 0 || p.y < 0 || p.x >= st.doc.w || p.y >= st.doc.h) return; commit(setCel(marked(P.floodMask(px(), st.doc.w, st.doc.h, p.x, p.y, st.tol, st.all), right))); return; }
    if (t == 'poly') { if (right) { endPoly(true); return; } const n = st.pts.length; if (n >= 6 && Math.hypot(p.x - st.pts[0], p.y - st.pts[1]) * st.z < 10) { endPoly(true); return; } st.pts = [...st.pts, p.x, p.y]; polyLive(p); return; }
    if (SHAPED[t]) { drag = {kind: 'shape', start: p, erase: right}; move(e, p); return; }
    const mask = P.stroke(new Float32Array(st.doc.w * st.doc.h), st.doc.w, st.doc.h, p.x, p.y, p.x, p.y, brush()); drag = {kind: 'brush', erase: right || t == 'erase', mask, last: p, start: p}; live = marked(mask, drag.erase); paintSoon();
  }
  function polyLive(p) { const m = P.polyMask(st.doc.w, st.doc.h, p ? [...st.pts, p.x, p.y] : st.pts, {fill: st.solid && st.pts.length > 3, size: st.size, tip: st.tip, smooth: st.smooth, open: st.pts.length < 4}); live = marked(m); paintSoon(); }
  function up(e) {
    fingers.delete(e.pointerId); if (pinch) { if (!fingers.size) pinch = null; return; }
    const d = drag; drag = null; cursor(); if (!d) return;
    if (d.kind == 'brush' || d.kind == 'shape') commit(setCel(marked(d.mask, d.erase, d.line)));
    if (d.kind == 'float') { if (d.to) landed(d.fl, d.to); else live = null; }
    if (d.kind == 'layer' && (d.dx || d.dy)) commit(setCel(live));
    if (d.kind == 'select') { if (st.sel && st.sel.w * st.sel.h < 2 && !d.moved) st.sel = null; renderSel(); }
    paintSoon();
  }
  cv.addEventListener('pointerdown', e => { if (el.classList.contains('side') && getComputedStyle(q('.st-shut')).display != 'none') { el.classList.remove('side'); return; } down(e); });
  cv.addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e);
    if (pinch && fingers.size == 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2, r = cv.getBoundingClientRect(), z = clamp(st.z * d / pinch.d, .1, 64), mx = x - r.left, my = y - r.top; st.ox = mx - (mx - st.ox) * z / st.z + x - pinch.x; st.oy = my - (my - st.oy) * z / st.z + y - pinch.y; st.z = z; st.fitted = false; pinch = {d, x, y}; zoomed(); return; }
    const p = at(e); st.at = p; if (drag) { move(e, p); return; } if (st.pts.length) polyLive(p); if (st.tool == 'select') cursor(corner(e) >= 0 ? 'nwse-resize' : inSel(p) ? 'move' : ''); if ('pencil erase'.includes(st.tool)) paintSoon();
  });
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); drag = null; live = null; pinch = null; paintSoon(); });
  cv.addEventListener('pointerleave', () => { st.at = null; paintSoon(); });
  cv.addEventListener('dblclick', () => { if (st.tool == 'poly') endPoly(true); });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  view.addEventListener('wheel', e => { e.preventDefault(); const b = cv.getBoundingClientRect(); if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= 100 && !e.deltaX) zoom(e.deltaY < 0 ? 1.25 : .8, e.clientX - b.left, e.clientY - b.top); else { st.ox -= e.deltaX; st.oy -= e.deltaY; st.fitted = false; paintSoon(); } }, {passive: false});
  const cursor = c => { cv.style.cursor = c || {hand: 'grab', move: 'move', text: st.text.at ? 'move' : 'text', stamp: 'copy'}[st.tool] || 'crosshair'; };
  function setTool(t) { if (st.pts.length) endPoly(false); if (st.tool == 'text' && t != 'text') { st.text.at = null; live = null; } st.tool = t; el.querySelectorAll('[data-tool]').forEach(b => { const on = b.dataset.tool == t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); cursor(); renderOpts(); renderSel(); if (t == 'text') textLive(true); if (t == 'stamp') iconPicker(); paintSoon(); }

  /* ---- colours and settings ---- */
  function renderColour() {
    const used = P.usedColours(st.doc, 16), sw = c => `<button data-c="${c}" style="background:${c}" class="${c == st.color ? 'on' : ''}" title="${c}" aria-label="${c}"></button>`;
    q('.st-col').innerHTML = `<div class="st-ink"><label class="st-chip" style="background:${st.color}" title="Colour"><input type="color" value="${st.color.toLowerCase()}" aria-label="Colour"></label><input class="fld mono" id="stHex" value="${st.color}" aria-label="Colour code" spellcheck="false" maxlength="7"></div>
      <div class="st-sw">${(fixed || SWATCHES).map(sw).join('')}</div>${used.length && !fixed ? `<p class="st-lab">In this drawing</p><div class="st-sw">${used.map(sw).join('')}</div>` : ''}${range('stOp', 'Opacity', 1, 100, st.opacity, '%')}`;
    const box = q('.st-col'), set = c => { st.color = c.toUpperCase(); if (st.tool == 'text') textLive(); if (st.tool == 'erase') setTool('pencil'); renderColour(); };
    box.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => set(b.dataset.c); b.oncontextmenu = e => { e.preventDefault(); st.color2 = b.dataset.c; st.blend = true; renderOpts(); }; });
    const c = box.querySelector('input[type=color]'); c.oninput = () => { st.color = c.value.toUpperCase(); c.parentElement.style.background = c.value; q('#stHex').value = st.color; }; c.onchange = () => set(c.value);
    q('#stHex').onchange = e => { let v = e.target.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) set(v); else e.target.value = st.color; };
    wireRanges(box, (_, v) => { st.opacity = v; if (st.tool == 'text') textLive(); });
  }
  function renderOpts() {
    const t = st.tool, box = q('.st-opts'), out = []; box.hidden = !PAINTS[t] || t == 'stamp'; if (box.hidden) { box.innerHTML = ''; return; }
    if (t == 'text') out.push(`<textarea class="fld" id="stText" rows="2" aria-label="Text" maxlength="400">${esc(st.text.value)}</textarea>`, `<div class="frow"><span class="lbl">Font</span><select class="fld" id="stFont" aria-label="Font"></select></div>`, `<div class="frow" id="stSizeRow"><span class="lbl">Size</span><select class="fld" id="stTs" aria-label="Size"></select></div>`, pickF('stAl', 'Align', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], st.text.align), `<div class="st-row"><label class="btn2 st-grow">${ico(I.plus)}Add a BDF font<input type="file" accept=".bdf" id="stBdf" hidden></label><button class="primary" id="stPlace">Place</button></div>`);
    else {
      if (SHAPED[t] && t != 'line') out.push(tog('solid', 'Filled', st.solid));
      if (t != 'fill' && !(SHAPED[t] && t != 'line' && st.solid)) out.push(range('size', 'Size', 1, 64, st.size, ' px'));
      if (t == 'rect') out.push(range('radius', 'Corners', 0, 64, st.radius, ' px'));
      if (t == 'oval') out.push(range('sweep', 'Part', 5, 360, st.sweep, '°'), range('from', 'Turn', 0, 359, st.from, '°'));
      if (t == 'fill') out.push(range('tol', 'Match', 0, 100, st.tol, '%'), tog('all', 'Everywhere', st.all));
      if (t == 'pencil' || t == 'erase' || t == 'line') out.push(pickF('tip', 'Tip', Object.entries(P.TIPS), st.tip));
      if (t != 'erase') out.push(pickF('pattern', 'Pattern', Object.entries(P.PATTERNS).map(([k, v]) => [k, v[0]]), st.pattern));
      if (SHAPED[t] && t != 'line') out.push(`<div class="frow"><span class="lbl">Fade to</span><div class="st-two">${st.blend ? `<label class="st-chip sm" style="background:${st.color2}"><input type="color" value="${st.color2.toLowerCase()}" id="stTo" aria-label="Second colour"></label>` : '<span></span>'}<button class="toggle${st.blend ? ' on' : ''}" id="blend" role="switch" aria-checked="${st.blend}" aria-label="Fade to a second colour"></button></div></div>`);
      if (t != 'fill') out.push(tog('smooth', 'Smooth edges', st.smooth));
      out.push(`<div class="frow"><span class="lbl">Mirror</span><div class="st-two"><button class="tbtn${st.mx ? ' on' : ''}" data-m="mx" title="Left and right" aria-label="Left and right" aria-pressed="${st.mx}">${ico(T.fliph)}</button><button class="tbtn${st.my ? ' on' : ''}" data-m="my" title="Up and down" aria-label="Up and down" aria-pressed="${st.my}">${ico(T.flipv)}</button></div></div>`);
      if (t == 'poly') out.push('<p class="note">Click to add corners. Double-click to finish.</p>');
    }
    box.innerHTML = out.join('');
    wireRanges(box, (k, v) => { st[k] = v; paintSoon(); });
    wireToggles(box, (k, on) => { st[k] = on; if (k == 'solid' || k == 'blend') renderOpts(); });
    for (const k of ['tip', 'pattern']) { const s = box.querySelector('#' + k); if (s) s.onchange = () => { st[k] = s.value; }; }
    box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { st[b.dataset.m] = !st[b.dataset.m]; renderOpts(); paintSoon(); });
    const to = box.querySelector('#stTo'); if (to) to.oninput = () => { st.color2 = to.value.toUpperCase(); to.parentElement.style.background = to.value; };
    if (t == 'text') wireText();
  }

  /* ---- text ---- */
  const bdf = {};
  async function wireText() {
    const f = q('#stFont'), sizes = q('#stTs'), pf = await pixelFonts().catch(() => ({})); if (!f.isConnected) return;
    Object.assign(bdf, pf);
    f.innerHTML = `<optgroup label="Pixel fonts">${Object.entries(bdf).map(([k, v]) => `<option value="px:${k}">${esc(v.n)}</option>`).join('')}</optgroup><optgroup label="Display fonts">${H.faces().map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</optgroup>`; f.value = st.text.font;
    const fill = () => { const px = f.value.startsWith('px:'); q('#stSizeRow').hidden = px; if (!px) { const l = H.sizes(f.value); if (!l.includes(st.text.size)) st.text.size = l.reduce((a, b) => Math.abs(b - st.text.size) < Math.abs(a - st.text.size) ? b : a); sizes.innerHTML = l.map(n => `<option${n == st.text.size ? ' selected' : ''}>${n}</option>`).join(''); } };
    fill(); f.onchange = () => { st.text.font = f.value; fill(); textLive(true); }; sizes.onchange = () => { st.text.size = +sizes.value; textLive(true); };
    q('#stAl').onchange = e => { st.text.align = e.target.value; textLive(); };
    const t = q('#stText'); t.oninput = () => { st.text.value = t.value; textLive(); }; t.onkeydown = e => { e.stopPropagation(); if (e.key == 'Enter' && (e.metaKey || e.ctrlKey)) placeText(); if (e.key == 'Escape') el.focus(); }; t.focus(); t.select();
    q('#stPlace').onclick = placeText;
    q('#stBdf').onchange = async e => { const file = e.target.files[0]; if (!file) return; try { const id = 'own' + Object.keys(bdf).length; bdf[id] = P.readBDF(await file.text()); st.text.font = 'px:' + id; renderOpts(); textLive(true); toast('Font added'); } catch (x) { toast(x.message); } };
  }
  async function textMask() {
    const t = st.text; if (t.font.startsWith('px:')) { await pixelFonts().then(f => Object.assign(bdf, f)); return P.textMask(bdf[t.font.slice(3)] || Object.values(bdf)[0], t.value, {align: t.align}); }
    const f = await H.font(t.font, t.size); if (f) return P.textMask(f, t.value, {align: t.align});
    const c = canvas(1, 1), rows = t.value.split('\n'), css = `${t.size}px ${H.family(t.font)}`; await document.fonts.load(css); let x = c.getContext('2d'); x.font = css; const w = Math.ceil(Math.max(1, ...rows.map(r => x.measureText(r).width))) + 4, lh = R(t.size * 1.15); c.width = w; c.height = lh * rows.length; x = c.getContext('2d'); x.font = css; x.textBaseline = 'middle'; x.textAlign = t.align; rows.forEach((r, i) => x.fillText(r, t.align == 'left' ? 2 : t.align == 'right' ? w - 2 : w / 2, lh * (i + .5)));
    const d = x.getImageData(0, 0, w, c.height).data; return {w, h: c.height, mask: Float32Array.from({length: w * c.height}, (_, i) => d[i * 4 + 3] / 255)};
  }
  let textNo = 0;
  async function textLive(centre) {
    const no = ++textNo; let m; try { m = await textMask(); } catch (e) { toast('That font could not be opened.'); return; } if (no != textNo || st.tool != 'text' || closed) return;
    const {w, h: hh} = st.doc, t = st.text; if (!t.at || centre && !t.moved) t.at = {x: R((w - m.w) / 2), y: R((hh - m.h) / 2)}; t.w = m.w; t.h = m.h;
    const full = new Float32Array(w * hh); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const X = x + t.at.x, Y = y + t.at.y; if (X >= 0 && Y >= 0 && X < w && Y < hh) full[Y * w + X] = fixed || !st.smooth ? m.mask[y * m.w + x] >= .5 ? 1 : 0 : m.mask[y * m.w + x]; }
    live = marked(full); paintSoon(); cursor();
  }
  async function placeText() { if (!st.text.value.trim() || !usable()) return; await textLive(); if (live) { commit(setCel(live)); setTool('select'); } }

  /* ---- icons ---- */
  function iconPicker() {
    const m = modal(`<div class="sheet md"><div class="sheet-h"><div class="grow"><h2>Icons</h2></div>${xBtn}</div><div class="sheet-b"><input class="fld" id="stQ" placeholder="Search icons" aria-label="Search icons"><div class="st-icons" role="list"></div></div></div>`, () => { if (st.tool == 'stamp') setTool('pencil'); });
    const box = m.el.querySelector('.st-icons'), qi = m.el.querySelector('#stQ'); let all = [];
    const show = () => { const s = qi.value.trim().toLowerCase(), l = all.filter(i => !s || i.find.includes(s)).slice(0, 160); box.innerHTML = l.length ? l.map(i => `<button data-n="${esc(i.name)}" title="${esc(i.name.replace(/-/g, ' '))}" aria-label="${esc(i.name.replace(/-/g, ' '))}">${ico(`<path d="${i.path}"/>`)}</button>`).join('') : '<p class="note">Nothing found</p>'; box.querySelectorAll('button').forEach(b => b.onclick = () => { const i = all.find(x => x.name == b.dataset.n), z = Math.max(8, R(Math.min(st.doc.w, st.doc.h) * .6)), p = E.drawShape({type: 'shape', shape: 'icon', path: i.path, w: z, h: z, bg: st.color}); m.close(); floatIn(st.smooth && !fixed ? p : p.map((v, k) => k % 4 == 3 ? v > 127 ? 255 : 0 : v), z, z); }); };
    qi.oninput = show; qi.focus(); H.icons().then(l => { all = l; show(); }, () => { box.innerHTML = '<p class="note">The icons could not be loaded. Check your connection and try again.</p>'; });
  }

  /* ---- what is selected ---- */
  function renderSel() {
    const box = q('.st-sel'), on = st.tool == 'select' || st.tool == 'move'; box.hidden = !on; if (!on) { box.innerHTML = ''; return; }
    const all = st.tool == 'move' || !st.sel, b = (a, i, n) => `<button class="tbtn" data-s="${a}" title="${n}" aria-label="${n}">${ico(i)}</button>`;
    box.innerHTML = `<p class="st-lab">${all ? 'Whole layer' : `${st.sel.w} × ${st.sel.h}`}</p><div class="st-acts">${b('fh', T.fliph, 'Flip left and right')}${b('fv', T.flipv, 'Flip up and down')}${b('tl', T.turnl, 'Turn left')}${b('tr', T.turnr, 'Turn right')}${b('copy', I.copy, 'Copy')}${b('cut', T.cut, 'Cut')}${b('del', I.trash, 'Delete')}${all ? '' : b('crop', T.crop, 'Crop to this')}</div><div class="st-acts">${[['l', 'al', 'Align left'], ['c', 'ac', 'Align centre'], ['r', 'ar', 'Align right'], ['t', 'at', 'Align top'], ['m', 'am', 'Align middle'], ['b', 'ab', 'Align bottom']].map(([k, i, n]) => b('a' + k, I[i], n)).join('')}</div>${numF('stTurn', 'Turn', 0, -360, 360)}`;
    box.querySelectorAll('[data-s]').forEach(x => x.onclick = () => act(x.dataset.s));
    q('#stTurn').onchange = e => { const v = num(e.target.value, -360, 360, 0); if (v % 360 && usable()) turnBy(v); };
  }
  function turnBy(v) { const s = st.sel; if (!s) { commit(setCel(P.turn(px(), st.doc.w, st.doc.h, v, st.smooth))); return; } const fl = lifted(), d = Math.ceil(Math.hypot(fl.w, fl.h)), big = P.turn(P.crop(fl.piece, fl.w, fl.h, -((d - fl.w) >> 1), -((d - fl.h) >> 1), d, d), d, d, v, st.smooth), b = P.bounds([big], d, d); if (!b) return; landed({base: fl.base, piece: P.crop(big, d, d, b.x, b.y, b.w, b.h), w: b.w, h: b.h}, {x: s.x + R(fl.w / 2) - (d >> 1) + b.x, y: s.y + R(fl.h / 2) - (d >> 1) + b.y, w: b.w, h: b.h}); }
  function act(a) {
    const {w, h: hh} = st.doc, s = st.sel || (a == 'copy' || a == 'cut' || a[0] == 'a' ? P.bounds([px()], w, hh) : null);
    if (a == 'copy' || a == 'cut') { if (!s) return; clip = {px: P.crop(px(), w, hh, s.x, s.y, s.w, s.h), w: s.w, h: s.h}; try { frameBlob(clip.px, s.w, s.h).then(b => navigator.clipboard.write([new ClipboardItem({'image/png': b})])).catch(() => {}); } catch (e) {} if (a == 'copy') { toast('Copied'); return; } }
    if (!usable()) return;
    if (a == 'cut' || a == 'del') { commit(setCel(P.paint(px(), w, hh, P.rectMask(w, hh, 0, 0, w - 1, hh - 1, {fill: true}), {erase: true, clip: st.sel}))); return; }
    if (a == 'crop') { commit(P.cropDoc(st.doc, s.x, s.y, s.w, s.h), {sel: null}); fit(); return; }
    if (a[0] == 'a') { if (!s) return; const to = {...s}; if (a == 'al') to.x = 0; if (a == 'ac') to.x = R((w - s.w) / 2); if (a == 'ar') to.x = w - s.w; if (a == 'at') to.y = 0; if (a == 'am') to.y = R((hh - s.h) / 2); if (a == 'ab') to.y = hh - s.h; if (st.sel) landed(lifted(), to); else commit(setCel(P.shift(px(), w, hh, to.x - s.x, to.y - s.y))); return; }
    if (st.sel) { const fl = lifted(), quarter = a == 'tl' || a == 'tr', piece = quarter ? P.quarter(fl.piece, fl.w, fl.h, a == 'tl') : P.flip(fl.piece, fl.w, fl.h, a == 'fv'), nw = quarter ? fl.h : fl.w, nh = quarter ? fl.w : fl.h; landed({base: fl.base, piece, w: nw, h: nh}, {x: s.x + R((s.w - nw) / 2), y: s.y + R((s.h - nh) / 2), w: nw, h: nh}); }
    else if (a == 'fh' || a == 'fv') commit(setCel(P.flip(px(), w, hh, a == 'fv')));
    else if (w == hh) commit(setCel(P.quarter(px(), w, hh, a == 'tl'))); else commit(P.turnDoc(st.doc, a == 'tl')), fit();
  }
  let clip = null;
  const paste = () => { if (clip) floatIn(clip.px, clip.w, clip.h); };
  const frameBlob = async (p, w, h2) => new Blob([await png(p, w, h2)], {type: 'image/png'});

  /* ---- layers ---- */
  function renderLayers() {
    const box = q('.st-layers'), n = st.doc.layers.length;
    box.innerHTML = `<div class="st-lh"><b>Layers</b><button class="tbtn" data-l="add" title="Add a layer" aria-label="Add a layer">${ico(I.plus)}</button><button class="tbtn" data-l="dup" title="Duplicate" aria-label="Duplicate layer">${ico(I.dup)}</button><button class="tbtn" data-l="merge" title="Merge down" aria-label="Merge down"${st.l ? '' : ' disabled'}>${ico(T.merge)}</button><button class="tbtn" data-l="del" title="Delete" aria-label="Delete layer"${n > 1 ? '' : ' disabled'}>${ico(I.trash)}</button></div>
      <div role="listbox" aria-label="Layers">${st.doc.layers.map((l, i) => `<div class="st-l${i == st.l ? ' on' : ''}${l.hidden ? ' off' : ''}" data-i="${i}" draggable="true" role="option" aria-selected="${i == st.l}" tabindex="0"><canvas width="${st.doc.w}" height="${st.doc.h}"></canvas><span class="nm">${esc(l.name)}</span><button class="x" data-k="locked" title="${l.locked ? 'Unlock' : 'Lock'}" aria-label="${l.locked ? 'Unlock' : 'Lock'}">${ico(l.locked ? I.lock : I.unlock)}</button><button class="x" data-k="hidden" title="${l.hidden ? 'Show' : 'Hide'}" aria-label="${l.hidden ? 'Show' : 'Hide'}">${ico(l.hidden ? I.eyeoff : I.eye)}</button></div>`).reverse().join('')}</div>${range('stLo', 'Layer', 0, 100, layer().opacity, '%')}`;
    box.querySelectorAll('.st-l').forEach(r => {
      const i = +r.dataset.i, l = st.doc.layers[i], p = st.doc.frames[st.f].cels[l.id]; if (p) r.querySelector('canvas').getContext('2d').drawImage(viewOf(p, st.doc.w, st.doc.h).c, 0, 0);
      const go = () => { st.l = i; st.float = null; renderLayers(); paintSoon(); };
      r.onclick = e => { if (e.target.closest('button,input')) return; if (e.detail == 2) rename(r.querySelector('.nm')); else if (i != st.l) go(); }; r.onkeydown = e => { if (e.target == r && (e.key == 'Enter' || e.key == ' ')) { e.preventDefault(); e.stopPropagation(); go(); } };
      r.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const d = P.copy(st.doc); d.layers[i][b.dataset.k] = !l[b.dataset.k]; commit(d, {l: i}); });
      const rename = s => { const inp = h(`<input class="fld" value="${esc(l.name)}" maxlength="40" aria-label="Layer name">`); r.draggable = false; s.replaceWith(inp); inp.focus(); inp.select(); let done = false; const end = keep => { if (done) return; done = true; const v = inp.value.trim(); if (keep && v && v != l.name) { const d = P.copy(st.doc); d.layers[i].name = v; commit(d); } else renderLayers(); }; inp.onblur = () => end(true); inp.onkeydown = x => { x.stopPropagation(); if (x.key == 'Enter') end(true); if (x.key == 'Escape') end(false); }; };
      r.ondragstart = e => { e.dataTransfer.setData('text/layer', i); e.dataTransfer.effectAllowed = 'move'; }; r.ondragover = e => { if (e.dataTransfer.types.includes('text/layer')) { e.preventDefault(); r.classList.add('over'); } }; r.ondragleave = () => r.classList.remove('over');
      r.ondrop = e => { e.preventDefault(); r.classList.remove('over'); const from = +e.dataTransfer.getData('text/layer'); if (from != i) commit(P.moveLayer(st.doc, from, i), {l: i}); };
    });
    box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const a = b.dataset.l, d = a == 'add' ? P.addLayer(st.doc, st.l) : a == 'dup' ? P.copyLayer(st.doc, st.l) : a == 'merge' ? P.mergeDown(st.doc, st.l) : P.removeLayer(st.doc, st.l); if (d === st.doc && (a == 'add' || a == 'dup')) toast('That is the most layers one drawing can have'); commit(d, {l: a == 'add' || a == 'dup' ? st.l + 1 : Math.max(0, st.l - 1)}); });
    wireRanges(box); const o2 = q('#stLo'); o2.onchange = () => { const d = P.copy(st.doc); d.layers[st.l].opacity = +o2.value; commit(d); };
  }

  /* ---- frames ---- */
  const msNow = () => st.doc.frames[st.f].ms, fpsNow = () => { const t = st.doc.frames.reduce((a, f) => a + f.ms, 0); return Math.round(st.doc.frames.length * 10000 / t) / 10; };
  function renderStrip() {
    const box = q('.st-strip'), n = st.doc.frames.length;
    if (box.querySelectorAll('.st-fr').length != n) {
      box.innerHTML = st.doc.frames.map((_, i) => `<button class="st-fr" data-i="${i}" role="option" draggable="true" aria-label="Frame ${i + 1}"><canvas></canvas><small>${i + 1}</small></button>`).join('') + `<button class="st-add" data-a="add" title="Add a frame (N)" aria-label="Add a frame">${ico(I.plus)}</button>`;
      box.querySelectorAll('.st-fr').forEach(b => {
        const i = +b.dataset.i;
        b.onclick = e => { if (e.shiftKey) { const [a, z] = [Math.min(st.f, i), Math.max(st.f, i)]; for (let k = a; k <= z; k++) st.picked.add(k); } else if (e.metaKey || e.ctrlKey) { st.picked.has(i) && st.picked.size > 1 ? st.picked.delete(i) : st.picked.add(i); } else st.picked = new Set([i]); goTo(i, true); };
        b.oncontextmenu = e => { e.preventDefault(); if (!st.picked.has(i)) { st.picked = new Set([i]); goTo(i, true); } frameMenu(e.clientX, e.clientY); };
        b.ondragstart = e => { e.dataTransfer.setData('text/frame', i); e.dataTransfer.effectAllowed = 'move'; }; b.ondragover = e => { if (e.dataTransfer.types.includes('text/frame')) { e.preventDefault(); b.classList.add('over'); } }; b.ondragleave = () => b.classList.remove('over');
        b.ondrop = e => { e.preventDefault(); b.classList.remove('over'); const from = +e.dataTransfer.getData('text/frame'); if (from != i) commit(P.moveFrame(st.doc, from, i), {f: i, picked: new Set([i])}); };
      });
      box.querySelector('.st-add').onclick = () => frameAct('add');
    }
    const k = Math.min(1, 96 / Math.max(st.doc.w, st.doc.h)), tw = Math.max(1, R(st.doc.w * k)), th = Math.max(1, R(st.doc.h * k));
    box.querySelectorAll('.st-fr').forEach((b, i) => {
      b.classList.toggle('on', i == st.f); b.classList.toggle('pick', st.picked.has(i)); b.setAttribute('aria-selected', st.picked.has(i)); b.title = `Frame ${i + 1}, ${st.doc.frames[i].ms} ms`;
      const key = stamp(i) + tw + 'x' + th; if (b.dataset.key == key) return; b.dataset.key = key; const c = b.firstChild, x = (c.width = tw, c.height = th, c.getContext('2d')); x.imageSmoothingEnabled = k < 1; x.drawImage(frameView(i), 0, 0, tw, th);
    });
    const many = n > 1, on = box.querySelector('.st-fr.on'); el.classList.toggle('one', !many); if (on && many) on.scrollIntoView({block: 'nearest', inline: 'nearest'});
    q('.st-play').hidden = !many; q('.st-go').innerHTML = ico(st.playing ? T.pause : I.play); q('.st-go').setAttribute('aria-label', st.playing ? 'Pause' : 'Play'); q('.st-go').title = st.playing ? 'Pause (Enter)' : 'Play (Enter)';
    if (!q('.st-rate').contains(document.activeElement)) {
      q('.st-rate').innerHTML = many ? `<label title="Frames a second">${numF('stFps', 'FPS', fpsNow(), 1, 60)}</label><label title="How long this frame stays, in milliseconds">${numF('stMs', 'ms', msNow(), 10, 60000)}</label><select class="fld" id="stLoop" aria-label="Repeat">${Object.entries({0: 'Forever', 1: 'Once', 2: 'Twice', 3: '3 times', 5: '5 times', 10: '10 times', ...(st.doc.loops in {0: 1, 1: 1, 2: 1, 3: 1, 5: 1, 10: 1} ? {} : {[st.doc.loops]: st.doc.loops + ' times'})}).map(([v, t]) => `<option value="${v}"${v == st.doc.loops ? ' selected' : ''}>${t}</option>`).join('')}</select><button class="tbtn${st.onion ? ' on' : ''}" data-a="onion" title="See the frames before and after (U)" aria-label="Onion skin" aria-pressed="${st.onion}">${ico(T.onion)}</button><button class="tbtn" data-a="frames" title="Frame actions" aria-label="Frame actions">${ico(I.more)}</button>` : '';
      const f = q('#stFps'); if (f) { f.onchange = () => { commit(P.setTimes(st.doc, 1000 / num(f.value, 1, 60, 10))); f.blur(); renderStrip(); }; const m = q('#stMs'); m.onchange = () => { commit(P.setTimes(st.doc, num(m.value, 10, 60000, 100), [...st.picked])); m.blur(); renderStrip(); }; q('#stLoop').onchange = e => { const d = P.copy(st.doc); d.loops = +e.target.value; commit(d); }; }
    }
  }
  function goTo(i, keep) { const n = st.doc.frames.length; st.f = (i + n) % n; if (!keep) st.picked = new Set([st.f]); st.float = null; live = null; renderStrip(); if (!st.playing) renderLayers(); paintSoon(); if (st.tool == 'text') textLive(); }
  function play() { if (st.doc.frames.length < 2) return; if (st.playing) { stop(); return; } st.playing = true; let round = 0; const start = st.f; const next = () => { if (closed || !st.playing) return; const last = st.f == st.doc.frames.length - 1; if (last && st.doc.loops && ++round >= st.doc.loops) { stop(); return; } st.f = last ? 0 : st.f + 1; paintSoon(); el.querySelectorAll('.st-fr').forEach((b, i) => b.classList.toggle('on', i == st.f)); playT = setTimeout(next, Math.max(16, msNow())); }; if (st.doc.loops && start == st.doc.frames.length - 1) st.f = 0; renderStrip(); paintSoon(); playT = setTimeout(next, Math.max(16, msNow())); }
  function stop() { st.playing = false; clearTimeout(playT); st.picked = new Set([st.f]); renderStrip(); renderLayers(); paintSoon(); }
  function frameAct(a) {
    const l = [...st.picked].sort((x, y) => x - y), full = roomFor(st.doc.w, st.doc.h), n = st.doc.frames.length;
    if ((a == 'add' || a == 'copy') && n + (a == 'copy' ? l.length : 1) > full) { toast(`This size has room for ${full} frames`); return; }
    if (a == 'add') commit(P.addFrame(st.doc, st.f), {f: st.f + 1, picked: new Set([st.f + 1])});
    if (a == 'copy') { let d = P.copy(st.doc); const end = l[l.length - 1]; d.frames.splice(end + 1, 0, ...l.map(i => ({ms: st.doc.frames[i].ms, cels: {...st.doc.frames[i].cels}}))); commit(d, {f: end + 1, picked: new Set(l.map((_, i) => end + 1 + i))}); }
    if (a == 'del') { if (l.length == n) { toast('A drawing keeps at least one frame'); return; } commit(P.removeFrames(st.doc, l), {f: Math.max(0, l[0] - (l[0] == n - l.length && l[0] ? 1 : 0)), picked: new Set()}); }
    if (a == 'left' && l[0]) commit(P.moveFrame(st.doc, st.f, st.f - 1), {f: st.f - 1, picked: new Set([st.f - 1])});
    if (a == 'right' && st.f < n - 1) commit(P.moveFrame(st.doc, st.f, st.f + 1), {f: st.f + 1, picked: new Set([st.f + 1])});
    if (a == 'rev') commit(P.reverse(st.doc)); if (a == 'pp') { if (n * 2 - 2 > full) toast(`This size has room for ${full} frames`); else commit(P.pingPong(st.doc)); }
    if (a == 'all') { st.picked = new Set(st.doc.frames.map((_, i) => i)); renderStrip(); }
  }
  const setLoops = v => { const d = P.copy(st.doc); d.loops = v; commit(d); };
  function frameMenu(x, y) { const run = a => () => frameAct(a), n = st.doc.frames.length; menu(x, y, [{i: 'dup', n: 'Duplicate', k: 'D', run: run('copy')}, {i: 'all', n: 'Select all', run: run('all')}, '-', {i: 'left', n: 'Move left', off: !st.f, run: run('left')}, {i: 'right', n: 'Move right', off: st.f == n - 1, run: run('right')}, '-', {i: 'redo', n: 'Reverse', off: n < 2, run: run('rev')}, {i: 'rotate', n: 'Play there and back', off: n < 3, run: run('pp')}, ...(n > 1 ? [st.doc.loops ? {i: 'redo', n: 'Repeat forever', run: () => setLoops(0)} : {i: 'play', n: 'Play once', run: () => setLoops(1)}] : []), '-', {i: 'trash', n: st.picked.size > 1 ? `Delete ${st.picked.size} frames` : 'Delete', bad: 1, off: n < 2, run: run('del')}]); }

  /* ---- size ---- */
  function openSize() {
    const {w, h: hh} = st.doc, m = modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>Size</h2></div>${xBtn}</div><div class="sheet-b"><div class="radio st-seg" role="group" aria-label="How to resize"><button data-v="scale" class="on">Resize the picture</button><button data-v="canvas">Change the canvas</button></div>
      <div class="g2">${numF('szW', 'W', w, 1, P.LIMITS.side)}${numF('szH', 'H', hh, 1, P.LIMITS.side)}</div><div id="szS">${tog('szK', 'Keep proportions', true)}${tog('szP', 'Sharp pixels', !st.smooth)}</div><div id="szC" hidden><div class="st-nine" role="group" aria-label="Where the drawing goes">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<button data-n="${i}" class="${i == 4 ? 'on' : ''}" aria-label="${['Top', 'Middle', 'Bottom'][i / 3 | 0]} ${['left', 'centre', 'right'][i % 3]}"></button>`).join('')}</div></div><button class="btn2 wide" id="szT">${ico(T.crop)}Trim empty edges</button></div>
      <div class="sheet-f"><div class="status" role="status"></div><button class="primary" id="szGo">Resize</button></div></div>`), f = s => m.el.querySelector(s); let mode = 'scale', keep = true, sharp = !st.smooth, spot = 4;
    m.el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { mode = b.dataset.v; m.el.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x == b)); f('#szS').hidden = mode != 'scale'; f('#szC').hidden = mode == 'scale'; });
    m.el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { spot = +b.dataset.n; m.el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x == b)); });
    wireToggles(m.el, (k, on) => { if (k == 'szK') keep = on; else sharp = on; });
    f('#szW').oninput = () => { if (keep && mode == 'scale') f('#szH').value = Math.max(1, R(+f('#szW').value * hh / w)); }; f('#szH').oninput = () => { if (keep && mode == 'scale') f('#szW').value = Math.max(1, R(+f('#szH').value * w / hh)); };
    const go = d => { if (d.w * d.h * d.frames.length > MOST) { f('.status').textContent = `That size has room for ${roomFor(d.w, d.h)} frames. This drawing has ${d.frames.length}.`; return; } m.close(); commit(d, {sel: null}); fit(); };
    f('#szT').onclick = () => { const b = P.bounds(P.flatFrames(st.doc).map(x => x.px), w, hh); if (!b) { f('.status').textContent = 'This drawing is empty.'; return; } m.close(); if (b.w != w || b.h != hh) { commit(P.cropDoc(st.doc, b.x, b.y, b.w, b.h), {sel: null}); fit(); } };
    f('#szGo').onclick = () => { const nw = num(f('#szW').value, 1, P.LIMITS.side, w), nh = num(f('#szH').value, 1, P.LIMITS.side, hh); if (nw == w && nh == hh) { m.close(); return; } if (nw * nh * st.doc.frames.length > MOST) { f('.status').textContent = `That size has room for ${roomFor(nw, nh)} frames. This drawing has ${st.doc.frames.length}.`; return; } go(mode == 'scale' ? P.scaleDoc(st.doc, nw, nh, sharp) : P.cropDoc(st.doc, -R((nw - w) * (spot % 3) / 2), -R((nh - hh) * (spot / 3 | 0) / 2), nw, nh)); };
  }

  /* ---- colours of a picture, used by Adjust and Import ---- */
  const TUNE = () => ({brightness: 0, contrast: 0, saturation: 0, grey: false, invert: false, gone: false, goneBy: 12, pal: limited || '', dither: 'floyd'});
  const tuneHTML = t => range('brightness', 'Brightness', -100, 100, t.brightness) + range('contrast', 'Contrast', -100, 100, t.contrast) + range('saturation', 'Colour', -100, 100, t.saturation) + tog('grey', 'Greyscale', t.grey) + tog('invert', 'Invert', t.invert) + tog('gone', 'Clear background', t.gone) + `<div id="goneRow"${t.gone ? '' : ' hidden'}>${range('goneBy', 'Match', 0, 60, t.goneBy, '%')}</div>` + pickF('pal', 'Colours', [['', 'All'], ...Object.entries(P.PALETTES).map(([k, v]) => [k, v[0]]), ['n16', 'Best 16'], ['n4', 'Best 4']], t.pal) + `<div id="ditRow"${t.pal ? '' : ' hidden'}>${pickF('dither', 'Dots', Object.entries(P.DITHERS), t.dither)}</div>`;
  function wireTune(box, t, fn) {
    wireRanges(box, (k, v) => { if (k in t) { t[k] = v; fn(); } }); wireToggles(box, (k, on) => { if (k in t) { t[k] = on; if (k == 'gone') box.querySelector('#goneRow').hidden = !on; fn(); } });
    for (const k of ['pal', 'dither']) box.querySelector('#' + k).onchange = e => { t[k] = e.target.value; box.querySelector('#ditRow').hidden = !t.pal; fn(); };
  }
  // The colour behind a picture is taken from its corner.
  function tuner(t, first, w, h2, all = [first]) {
    const c = t.gone && first[3] ? P.hex(first[0], first[1], first[2]) : null, adj = p => P.adjust(p, {...t, clear: c ? {color: c, by: t.goneBy} : null}), any = t.brightness || t.contrast || t.saturation || t.grey || t.invert || c, best = t.pal[0] == 'n' ? P.bestColours(all.filter((_, i) => i % Math.ceil(all.length / 12) == 0).map(adj), +t.pal.slice(1)) : null, pal = best || (t.pal ? P.PALETTES[t.pal][1] : null);
    return p => { const q2 = any ? adj(p) : p; return pal && pal.length ? P.reduce(q2, w, h2, pal, t.dither) : q2; };
  }
  function openAdjust() {
    const t = TUNE(), {w, h: hh} = st.doc, n = st.doc.frames.length, start = st.doc, base = px(); let all = n > 1;
    const m = modal(`<div class="sheet sm st-adjust"><div class="sheet-h"><div class="grow"><h2>Adjust</h2></div>${xBtn}</div><div class="sheet-b">${tuneHTML(t)}${n > 1 ? tog('every', 'Every frame', true) : ''}</div><div class="sheet-f"><span class="grow"></span><button class="btn2" data-x>Cancel</button><button class="primary" id="adGo">Apply</button></div></div>`, () => { live = null; paintSoon(); });
    m.el.classList.add('clearly'); let wait = 0;
    const show = () => { clearTimeout(wait); wait = setTimeout(() => { live = tuner(t, base, w, hh)(base); paintSoon(); }, 30); };
    wireTune(m.el, t, show); const ev = m.el.querySelector('#every'); if (ev) ev.onclick = () => { all = !all; ev.classList.toggle('on', all); ev.setAttribute('aria-checked', all); }; show();
    m.el.querySelector('#adGo').onclick = () => { clearTimeout(wait); const id = layer().id, every = all ? st.doc.frames.map(f => f.cels[id]).filter(Boolean) : [base], fn = tuner(t, base, w, hh, every); m.close(); if (!usable() || st.doc !== start) return; const d = P.copy(st.doc); d.frames.forEach((f, i) => { if (f.cels[id] && (all || i == st.f)) f.cels[id] = fn(f.cels[id]); }); commit(d); };
  }

  /* ---- import ---- */
  async function decode(file) {
    const url = URL.createObjectURL(file);
    if (/^video\//.test(file.type) || /\.(mp4|mov|webm|m4v)$/i.test(file.name)) {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('This video took too long to open.')), 20000); v.onloadeddata = () => { clearTimeout(t); ok(); }; v.onerror = () => { clearTimeout(t); no(new Error('This browser cannot open that video. Try MP4 or WebM.')); }; v.load(); });
      if (!isFinite(v.duration)) { v.currentTime = 1e7; await new Promise(ok => { v.ontimeupdate = ok; setTimeout(ok, 3000); }); v.ontimeupdate = null; } // some recordings only learn their length at the end
      return {kind: 'video', v, url, w: v.videoWidth, h: v.videoHeight, secs: isFinite(v.duration) ? v.duration : 1, name: file.name};
    }
    const head = new Uint8Array(await file.slice(0, 6).arrayBuffer());
    if (String.fromCharCode(...head.subarray(0, 4)) == 'GIF8') { const f = P.readGIF(new Uint8Array(await file.arrayBuffer()), 600); if (f.frames.length > 1) { URL.revokeObjectURL(url); return {kind: 'gif', w: f.w, h: f.h, frames: f.frames, loops: f.loops, secs: f.frames.reduce((a, x) => a + x.ms, 0) / 1000, name: file.name}; } }
    let img; try { img = await createImageBitmap(file); } catch (e) { img = new Image(); img.src = url; try { await img.decode(); } catch (x) { throw new Error('That file is not a picture or video this browser can open.'); } }
    const w = img.width || 256, h2 = img.height || 256, k = Math.min(1, 2048 / Math.max(w, h2)), c = canvas(R(w * k), R(h2 * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    return {kind: 'image', c, w: c.width, h: c.height, name: file.name};
  }
  const seek = (v, t) => new Promise(ok => { let done = false; const end = () => { if (!done) { done = true; v.removeEventListener('seeked', end); ok(); } }; if (Math.abs(v.currentTime - t) < .001 && v.readyState > 1) { ok(); return; } v.addEventListener('seeked', end); setTimeout(end, 2500); v.currentTime = t; });
  async function importFiles(files) {
    const list = [...files]; if (!list.length) return; let src;
    try { src = await Promise.all(list.length > 1 ? list.sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true})).slice(0, P.LIMITS.frames).map(decode) : [decode(list[0])]); } catch (e) { toast(e.message || 'That file could not be opened.'); return; }
    if (src.length > 1) { if (src.some(x => x.kind == 'video')) { toast('Add one video at a time'); return; } src = [{kind: 'list', items: src, w: Math.max(...src.map(x => x.w)), h: Math.max(...src.map(x => x.h)), name: list[0].name}]; }
    importWindow(src[0]);
  }
  function importWindow(src) {
    const empty = !P.usedColours(st.doc, 1).length, moving = src.kind != 'image';
    const s = {x: 0, y: 0, w: src.w, h: src.h, fit: 'contain', W: st.doc.w, H: st.doc.h, sharp: src.w <= 64 && src.h <= 64, fps: src.kind == 'video' ? 10 : 0, from: 0, to: src.secs || 0, cols: 1, rows: 1, how: moving || empty ? 'new' : 'layer', tune: TUNE()};
    // A new drawing takes the shape of what was picked, no larger than the display and small enough to play smoothly.
    const shape = (w, h) => { const most = moving ? 240 : 480, k = Math.min(1, most / Math.max(w, h), o.board.w / w, o.board.h / h); s.W = Math.max(1, R(w * k)); s.H = Math.max(1, R(h * k)); }; if (s.how == 'new') shape(src.w, src.h);
    const m = modal(`<div class="sheet st-import"><div class="sheet-h"><div class="grow"><h2>${{video: 'Import a video', gif: 'Import a GIF', list: 'Import pictures', image: 'Import a picture'}[src.kind]}</h2></div>${xBtn}</div>
      <div class="sheet-b st-two-up"><div class="st-from"><div class="st-stage"><canvas id="imS"></canvas><div class="st-crop"><i data-c="0"></i><i data-c="1"></i><i data-c="2"></i><i data-c="3"></i></div></div>${src.secs ? `<div class="st-trim"><label>Start<input type="range" id="imA" min="0" max="${src.secs}" step="0.01" value="0" aria-label="Start"><span></span></label><label>End<input type="range" id="imB" min="0" max="${src.secs}" step="0.01" value="${src.secs}" aria-label="End"><span></span></label></div>` : ''}</div>
      <div class="st-set"><div class="st-out"><canvas id="imO"></canvas><small id="imN" role="status"></small></div><div class="g2">${numF('imW', 'W', s.W, 1, P.LIMITS.side)}${numF('imH', 'H', s.H, 1, P.LIMITS.side)}</div>${pickF('imF', 'Fit', [['contain', 'Whole picture'], ['cover', 'Fill'], ['fill', 'Stretch']], s.fit)}${src.kind == 'video' ? range('imR', 'FPS', 1, 30, s.fps) : src.kind == 'gif' ? pickF('imG', 'FPS', [[0, 'As in the GIF'], [5, '5'], [10, '10'], [15, '15'], [20, '20'], [25, '25'], [30, '30']], 0) : ''}${src.kind == 'image' ? `<div class="frow"><span class="lbl">Frames in it</span><div class="g2">${numF('imC', '↔', 1, 1, 60)}${numF('imY', '↕', 1, 1, 60)}</div></div>` : ''}${tog('imP', 'Sharp pixels', s.sharp)}${tuneHTML(s.tune)}</div></div>
      <div class="sheet-f">${pickF('imH2', 'Add as', [['new', 'A new drawing'], ['layer', 'A layer'], ['frames', 'More frames']], s.how)}<span class="grow"></span><button class="primary" id="imGo">Import</button></div></div>`, () => { gone = true; if (src.v) { src.v.removeAttribute('src'); src.v.load(); URL.revokeObjectURL(src.url); } });
    let gone = false, playing = 0, frames = [], turn = 0, wait = 0; const f = x => m.el.querySelector(x), sc = f('#imS'), oc = f('#imO'), crop = f('.st-crop');
    const k = Math.min(1, 520 / src.w, 340 / src.h); sc.width = Math.max(1, R(src.w * k)); sc.height = Math.max(1, R(src.h * k)); f('.st-stage').style.aspectRatio = src.w + '/' + src.h; f('.st-stage').style.width = `min(100%, ${340 * src.w / src.h}px)`;
    const picture = src.kind == 'gif' ? i => viewOf(src.frames[i].px, src.w, src.h).c : null;
    const showSrc = c => { const x = sc.getContext('2d'); x.clearRect(0, 0, sc.width, sc.height); x.imageSmoothingEnabled = k < 1; x.drawImage(c, 0, 0, sc.width, sc.height); };
    const box = () => { crop.style.cssText = `left:${s.x / src.w * 100}%;top:${s.y / src.h * 100}%;width:${s.w / src.w * 100}%;height:${s.h / src.h * 100}%`; };
    // One picture at the size it will have on the display.
    function made(c, from = s, natW = src.w, natH = src.h) {
      const sx = from.x * natW / src.w, sy = from.y * natH / src.h, sw = from.w * natW / src.w, sh = from.h * natH / src.h, kx = s.W / sw, ky = s.H / sh, z = s.fit == 'contain' ? Math.min(kx, ky) : Math.max(kx, ky), dw = s.fit == 'fill' ? s.W : Math.max(1, R(sw * z)), dh = s.fit == 'fill' ? s.H : Math.max(1, R(sh * z)), t = canvas(Math.max(1, R(sw)), Math.max(1, R(sh))), x = ctxOf(t);
      x.drawImage(c, sx, sy, sw, sh, 0, 0, t.width, t.height); const d = x.getImageData(0, 0, t.width, t.height).data, p = E.sizeTo(d, t.width, t.height, dw, dh, s.sharp); return dw == s.W && dh == s.H ? p : P.crop(p, dw, dh, -R((s.W - dw) / 2), -R((s.H - dh) / 2), s.W, s.H);
    }
    // Which moments to take, and how long each one stays.
    function plan() {
      if (src.kind == 'video') { const len = Math.max(.02, s.to - s.from), n = Math.max(1, Math.round(len * s.fps)); return Array.from({length: n}, (_, i) => ({t: s.from + i / s.fps, ms: R(1000 / s.fps)})); }
      if (src.kind == 'gif') { const out = []; let t = 0; const at2 = src.frames.map((x, i) => { const a = t; t += x.ms / 1000; return {i, a, b: t, ms: x.ms}; }), inside = at2.filter(x => x.a >= s.from - .001 && x.a < s.to - .001 || at2.length == 1); if (!s.fps) return inside; for (let c = s.from; c < s.to - .001; c += 1 / s.fps) out.push({i: (at2.find(x => c < x.b) || at2[at2.length - 1]).i, ms: R(1000 / s.fps)}); return out; }
      if (src.kind == 'list') return src.items.flatMap((x, i) => x.frames ? x.frames.map((_, j) => ({i, j, ms: x.frames[j].ms})) : [{i, ms: 100}]);
      const n = s.cols * s.rows; return Array.from({length: n}, (_, i) => ({i, ms: 100}));
    }
    async function take(p) {
      if (src.kind == 'video') { await seek(src.v, Math.min(p.t, Math.max(0, src.secs - .01))); return made(src.v); }
      if (src.kind == 'gif') return made(picture(p.i));
      if (src.kind == 'list') { const x = src.items[p.i], c = x.c || viewOf(x.frames[p.j || 0].px, x.w, x.h).c; return made(c, {x: 0, y: 0, w: src.w, h: src.h}, x.w, x.h); }
      const w = s.w / s.cols, h2 = s.h / s.rows; return made(src.c, {x: s.x + p.i % s.cols * w, y: s.y + Math.floor(p.i / s.cols) * h2, w, h: h2});
    }
    const room = () => Math.max(0, roomFor(s.W, s.H) - (s.how == 'frames' ? st.doc.frames.length : 0));
    async function refreshOut() {
      const no = ++turn, all = plan(), n = Math.min(all.length, room()), few = [], step = Math.max(1, Math.ceil(n / 24)); clearTimeout(playing);
      for (let i = 0; i < n; i += step) { few.push({px: await take(all[i]), ms: all[i].ms * step}); if (no != turn || gone) return; if (i == 0) show(few[0].px); }
      if (!few.length) return;
      const fn = tuner(s.tune, few[0].px, s.W, s.H, few.map(x => x.px)), fw = s.W, fh2 = s.H; frames = few.map(x => ({...x, px: fn(x.px), w: fw, h: fh2})); show(frames[0].px, fw, fh2); if (src.kind == 'video') { await seek(src.v, s.from); if (no != turn || gone) return; showSrc(src.v); }
      const pal = E.paletteOf(frames.map(x => x.px)), kb = frames.reduce((a, x) => a + E.picBytes(E.packPicture(x.px, s.W, s.H, pal)).length, 0) / frames.length * n / 1024;
      f('#imN').textContent = (n > 1 ? `${n} frames, ` : '') + `about ${Math.max(1, R(kb))} KB on your board` + (n < all.length ? `. The first ${n} of ${all.length} fit` : ''); f('#imGo').disabled = !n;
      let i = 0; const run = () => { if (gone || no != turn) return; show(frames[i].px, frames[i].w, frames[i].h); const ms = frames[i].ms; i = (i + 1) % frames.length; if (frames.length > 1 && !calm.matches) playing = setTimeout(run, Math.max(30, ms)); }; run();
    }
    function show(p, w = s.W, h2 = s.H) { oc.width = w; oc.height = h2; oc.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p), w, h2), 0, 0); oc.style.imageRendering = w < 200 ? 'pixelated' : 'auto'; oc.style.width = `min(100%, ${R(w * Math.min(220 / w, 150 / h2))}px)`; }
    const soon = () => { clearTimeout(wait); turn++; wait = setTimeout(refreshOut, 90); };
    showSrc(src.kind == 'video' ? src.v : src.kind == 'gif' ? picture(0) : src.kind == 'list' ? src.items[0].c || viewOf(src.items[0].frames[0].px, src.items[0].w, src.items[0].h).c : src.c); box(); refreshOut();
    wireTune(m.el, s.tune, soon); m.el.querySelector('#imP').addEventListener('click', () => { s.sharp = m.el.querySelector('#imP').classList.contains('on'); soon(); });
    const onW = () => { s.W = num(f('#imW').value, 1, P.LIMITS.side, s.W); s.H = num(f('#imH').value, 1, P.LIMITS.side, s.H); soon(); }; f('#imW').onchange = f('#imH').onchange = onW;
    f('#imF').onchange = e => { s.fit = e.target.value; soon(); }; f('#imH2').onchange = e => { s.how = e.target.value; const lock = s.how != 'new'; if (lock) { s.W = st.doc.w; s.H = st.doc.h; } else shape(s.w / s.cols, s.h / s.rows); f('#imW').value = s.W; f('#imH').value = s.H; f('#imW').disabled = f('#imH').disabled = lock; soon(); }; f('#imH2').onchange({target: f('#imH2')});
    const fr = f('#imR'); if (fr) fr.addEventListener('input', () => { s.fps = +fr.value; soon(); }); const fg = f('#imG'); if (fg) fg.onchange = () => { s.fps = +fg.value; soon(); };
    for (const [id, key] of [['#imC', 'cols'], ['#imY', 'rows']]) { const x = f(id); if (x) x.onchange = () => { s[key] = num(x.value, 1, 60, 1); if (s.how == 'new') { shape(s.w / s.cols, s.h / s.rows); f('#imW').value = s.W; f('#imH').value = s.H; } soon(); }; }
    const a = f('#imA'), b = f('#imB'); if (a) { const say = () => { a.nextElementSibling.textContent = s.from.toFixed(1) + ' s'; b.nextElementSibling.textContent = s.to.toFixed(1) + ' s'; }; say(); a.oninput = () => { s.from = Math.min(+a.value, s.to - .05); a.value = s.from; say(); soon(); }; b.oninput = () => { s.to = Math.max(+b.value, s.from + .05); b.value = s.to; say(); soon(); }; }
    if (src.kind != 'list') crop.addEventListener('pointerdown', e => {
      e.preventDefault(); crop.setPointerCapture(e.pointerId); const c = e.target.dataset.c, r = sc.getBoundingClientRect(), z = src.w / r.width, s0 = {...s}, x0 = e.clientX, y0 = e.clientY;
      const mv = x => { const dx = (x.clientX - x0) * z, dy = (x.clientY - y0) * z; if (c == null) { s.x = clamp(R(s0.x + dx), 0, src.w - s.w); s.y = clamp(R(s0.y + dy), 0, src.h - s.h); } else { const l = c % 2 == 0, t = c < 2, x2 = s0.x + s0.w, y2 = s0.y + s0.h; if (l) { s.x = clamp(R(s0.x + dx), 0, x2 - 1); s.w = x2 - s.x; } else s.w = clamp(R(s0.w + dx), 1, src.w - s.x); if (t) { s.y = clamp(R(s0.y + dy), 0, y2 - 1); s.h = y2 - s.y; } else s.h = clamp(R(s0.h + dy), 1, src.h - s.y); if (s.how == 'new') { shape(s.w / s.cols, s.h / s.rows); f('#imW').value = s.W; f('#imH').value = s.H; } } box(); };
      const end = () => { crop.removeEventListener('pointermove', mv); crop.removeEventListener('pointerup', end); soon(); }; crop.addEventListener('pointermove', mv); crop.addEventListener('pointerup', end);
    }); else crop.hidden = true;
    f('#imGo').onclick = async () => {
      const go = f('#imGo'), all = plan().slice(0, room()), out = []; turn++; clearTimeout(playing); clearTimeout(wait); go.disabled = true;
      for (let i = 0; i < all.length; i++) { out.push({px: await take(all[i]), ms: all[i].ms}); if (gone) return; if (i % 4 == 0) { f('#imN').textContent = `${i + 1} of ${all.length} frames`; await new Promise(r => setTimeout(r)); } }
      const fn = tuner(s.tune, out[0].px, s.W, s.H, out.map(x => x.px)); for (let i = 0; i < out.length; i++) { out[i].px = fn(out[i].px); if (i % 8 == 7) { await new Promise(r => setTimeout(r)); if (gone) return; } }
      const name = String(src.name || 'Picture').replace(/\.\w+$/, '').slice(0, 40), loops = src.loops || 0; m.close(); st.sel = null;
      if (s.how == 'new') { const d = P.fromFrames(s.W, s.H, out, loops); d.layers[0].name = name; commit(d, {f: 0, l: 0, picked: new Set([0])}); fit(); }
      else if (s.how == 'frames') { const d = P.copy(st.doc), id = layer().id; d.frames.splice(st.f + 1, 0, ...out.map(x => ({ms: x.ms, cels: {[id]: x.px}}))); commit(d, {f: st.f + 1, picked: new Set([st.f + 1])}); }
      else { let d = P.addLayer(st.doc, st.l, name); if (d === st.doc) { toast('That is the most layers one drawing can have'); return; } const id = d.layers[st.l + 1].id; d.frames.forEach((fr2, i) => { fr2.cels[id] = out[i % out.length].px; }); for (let i = d.frames.length; i < out.length && i < roomFor(d.w, d.h); i++) d.frames.push({ms: out[i].ms, cels: {...d.frames[d.frames.length - 1].cels, [id]: out[i].px}}); commit(d, {l: st.l + 1}); }
    };
  }
  function importMenu(e) { const b = e.currentTarget.getBoundingClientRect(); menu(b.left, b.bottom + 6, [{i: 'image', n: 'Picture, GIF or video', run: () => q('.st-file').click()}, {i: 'code', n: 'Picture in code', run: codeWindow}]); }
  // Turns the numbers from someone's sketch back into a picture.
  function codeWindow() {
    const m = modal(`<div class="sheet md"><div class="sheet-h"><div class="grow"><h2>Picture in code</h2></div>${xBtn}</div><div class="sheet-b"><textarea class="fld mono" id="cdT" rows="7" placeholder="const uint8_t logo[] = {0x00, 0x18, …};" aria-label="Code" spellcheck="false"></textarea><div class="g2 st-gap">${numF('cdW', 'W', st.doc.w, 1, P.LIMITS.side)}${numF('cdH', 'H', st.doc.h, 1, P.LIMITS.side)}</div>${pickF('cdF', 'Format', [['', 'Paste the code first']], '')}${tog('cdS', 'Swap byte order', false)}${tog('cdI', 'Invert', false)}<div class="st-out"><canvas id="cdO" hidden></canvas><small id="cdN" role="status"></small></div></div><div class="sheet-f"><span class="grow"></span><button class="primary" id="cdGo" disabled>Import</button></div></div>`), f = x => m.el.querySelector(x); let out = [], swap = false, invert = false;
    const run = () => {
      const lists = P.readNumbers(f('#cdT').value); let w = num(f('#cdW').value, 1, P.LIMITS.side, 1), hh = num(f('#cdH').value, 1, P.LIMITS.side, 1); const size = /(\d{1,4})\s*[x×,]\s*(\d{1,4})\s*(?:px)?/.exec((/\/\*[\s\S]*?\*\/|\/\/.*/.exec(f('#cdT').value) || [''])[0]);
      let ways = lists.length ? P.formatsFor(lists[0], w, hh) : []; if (!ways.length && size && P.formatsFor(lists[0] || [], +size[1], +size[2]).length) { w = +size[1]; hh = +size[2]; f('#cdW').value = w; f('#cdH').value = hh; ways = P.formatsFor(lists[0], w, hh); }
      const sel = f('#cdF'), was = sel.value; sel.innerHTML = ways.length ? ways.map(x => `<option value="${x}">${P.FORMATS[x]}</option>`).join('') : `<option value="">${lists.length ? 'Check the width and height' : 'Paste the code first'}</option>`; if (ways.includes(was)) sel.value = was;
      out = ways.length ? lists.filter(l => l.length == lists[0].length).slice(0, roomFor(w, hh)).map(l => ({px: P.fromNumbers(l, w, hh, sel.value, {swap, invert}), ms: 100})) : [];
      const c = f('#cdO'); c.hidden = !out.length; f('#cdGo').disabled = !out.length; f('#cdN').textContent = out.length ? (out.length > 1 ? out.length + ' frames, ' : '') + `${w} × ${hh}` : lists.length ? `${lists[0].length} numbers do not make a ${w} × ${hh} picture` : ''; if (out.length) { c.width = w; c.height = hh; c.style.width = Math.min(300, w * Math.max(1, Math.floor(Math.min(300 / w, 150 / hh)))) + 'px'; c.getContext('2d').putImageData(new ImageData(out[0].px, w, hh), 0, 0); out.w = w; out.h = hh; }
    };
    f('#cdT').oninput = run; f('#cdW').oninput = f('#cdH').oninput = run; f('#cdF').onchange = run; wireToggles(m.el, (k, on) => { if (k == 'cdS') swap = on; else invert = on; run(); }); f('#cdT').focus();
    f('#cdGo').onclick = () => { const d = P.fromFrames(out.w, out.h, out); m.close(); commit(d, {f: 0, l: 0, sel: null, picked: new Set([0])}); fit(); };
  }

  /* ---- export ---- */
  function openExport() {
    const flat = P.flatFrames(st.doc), n = flat.length, {w, h: hh} = st.doc, name = E.ident(o.name).toLowerCase() || 'drawing';
    const opts = [['png', 'PNG', n > 1 ? 'This frame' : 'Clear background kept'], ...(n > 1 ? [['gif', 'GIF', `${n} frames, ${fpsNow()} FPS`], ['sheet', 'Sprite sheet', 'All frames in one PNG'], ['zip', 'All frames', 'A PNG for each one']] : []), ['bmp', 'BMP', 'For SD cards and CircuitPython']];
    let pick = n > 1 ? 'gif' : 'png', scale = 1, bits = 24;
    const m = modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>Export</h2></div>${xBtn}</div><div class="sheet-b"><div class="st-kinds" role="radiogroup" aria-label="File type">${opts.map(([k, a, b]) => `<button role="radio" data-k="${k}"><b>${a}</b><small>${b}</small></button>`).join('')}</div>${pickF('exS', 'Size', [1, 2, 4, 8].filter(k => k == 1 || w * k <= 4096 && hh * k <= 4096).map(k => [k, `${w * k} × ${hh * k}`]), 1)}<div id="exB">${pickF('exBits', 'Colours', [[24, 'All, 24-bit'], [8, '256'], [1, 'Black and white']], 24)}</div></div><div class="sheet-f"><div class="status" role="status"></div><button class="primary" id="exGo">${ico(I.dl)}Download</button></div></div>`), f = x => m.el.querySelector(x);
    const show = () => { m.el.querySelectorAll('[data-k]').forEach(b => { b.classList.toggle('on', b.dataset.k == pick); b.setAttribute('aria-checked', b.dataset.k == pick); }); f('#exB').hidden = pick != 'bmp'; }; show();
    m.el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { pick = b.dataset.k; show(); }); f('#exS').onchange = e => { scale = +e.target.value; }; f('#exBits').onchange = e => { bits = +e.target.value; };
    f('#exGo').onclick = async () => {
      const st2 = f('.status'), W = w * scale, Hh = hh * scale, big = p => scale == 1 ? p : E.sizeTo(p, w, hh, W, Hh, true); st2.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; await new Promise(r => setTimeout(r, 30));
      try {
        if (pick == 'png') await saveFile(name + '.png', new Blob([await png(big(flat[st.f].px), W, Hh)], {type: 'image/png'}), st2);
        if (pick == 'gif') await saveFile(name + '.gif', new Blob([P.writeGIF(flat.map(x => ({ms: x.ms, px: big(x.px)})), W, Hh, st.doc.loops)], {type: 'image/gif'}), st2);
        if (pick == 'bmp') await saveFile(name + '.bmp', new Blob([P.writeBMP(big(flat[st.f].px), W, Hh, bits, o.bg)], {type: 'image/bmp'}), st2);
        if (pick == 'sheet') { const c = Math.ceil(Math.sqrt(n)), s = P.sheet(flat.map(x => big(x.px)), W, Hh, c); await saveFile(name + '_sheet.png', new Blob([await png(s.px, s.w, s.h)], {type: 'image/png'}), st2); }
        if (pick == 'zip') { const z = new JSZip(); for (let i = 0; i < n; i++) z.file(`${name}_${String(i + 1).padStart(3, '0')}.png`, await png(big(flat[i].px), W, Hh)); await saveFile(name + '_frames.zip', await z.generateAsync({type: 'blob'}), st2); }
      } catch (e) { st2.textContent = 'The file could not be made. ' + (e.message || ''); }
    };
  }

  /* ---- finishing ---- */
  async function finish() {
    if (st.pts.length) endPoly(true); if (st.tool == 'text' && live) await placeText();
    if (!st.changed) { close(); return; }
    const {w, h: hh} = st.doc, n = st.doc.frames.length, b = q('[data-a=done]'); b.disabled = true;
    try {
      const flat = P.flatFrames(st.doc), one = P.sheet(flat.map(x => x.px), w, hh), src = await pngURL(one.px, one.w, one.h), used = E.paletteOf(flat.map(x => x.px)), times = st.doc.frames.map(x => x.ms);
      if (src.length > E.PICTURE_LIMIT) { toast('This drawing is too large to save. Use a smaller size, fewer frames or fewer colours in Adjust.'); b.disabled = false; return; }
      let layers = null;
      if (st.doc.layers.length > 1) { layers = []; let size = 0; for (const l of st.doc.layers) { const s = P.sheet(st.doc.frames.map(x => x.cels[l.id] || P.blankPx(w, hh)), w, hh), u = await pngURL(s.px, s.w, s.h); size += u.length; layers.push({name: l.name, opacity: l.opacity, hidden: l.hidden, locked: l.locked, src: u}); if (size > E.LAYERS_LIMIT) { layers = null; toast('Saved as one layer, because the layers take too much space'); break; } } }
      o.save({src, w, h: hh, frames: n, times: times.every(t => t == times[0]) ? String(times[0]) : times.join(','), loops: st.doc.loops, colors: used && used.pal.length <= 16 ? [2, 4, 16].find(k => k >= used.pal.length) : undefined, pixel: !st.smooth || Math.max(w, hh) <= 64, layers});
      close();
    } catch (e) { b.disabled = false; toast('This drawing could not be saved. ' + (e.message || '')); }
  }
  function cancel() {
    if (!st.undo.length) { close(); return; }
    const m = modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>Keep your changes?</h2></div>${xBtn}</div><div class="sheet-f"><span class="grow"></span><button class="btn2" id="kpN">Discard</button><button class="primary" id="kpY">Keep</button></div></div>`);
    m.el.querySelector('#kpN').onclick = () => { m.close(); close(); }; m.el.querySelector('#kpY').onclick = () => { m.close(); finish(); };
  }
  function close() { if (closed) return; closed = true; clearTimeout(playT); cancelAnimationFrame(raf); document.removeEventListener('keydown', keys, true); document.removeEventListener('keyup', keyup); document.removeEventListener('paste', pasted, true); ro.disconnect(); el.classList.add('out'); setTimeout(() => el.remove(), calm.matches ? 0 : 180); if (back && back.isConnected) back.focus({preventScroll: true}); }

  /* ---- buttons and keys ---- */
  const RUN = {cancel, done: finish, size: openSize, undo: () => step(st.undo, st.redo), redo: () => step(st.redo, st.undo), adjust: () => usable() && openAdjust(), code: () => openCode({name: o.name, frames: P.flatFrames(st.doc), w: st.doc.w, h: st.doc.h, loops: st.doc.loops, frame: st.f, board: o.board, bg: o.bg}), export: openExport, out: () => zoom(.8), in: () => zoom(1.25), fit, grid: () => { st.grid = !st.grid; refresh(); }, panel: () => el.classList.toggle('side'), play, prev: () => goTo(st.f - 1), next: () => goTo(st.f + 1), onion: () => { st.onion = !st.onion; renderStrip(); paintSoon(); }};
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !el.contains(b)) return; const a = b.dataset.a; if (a == 'import') importMenu({currentTarget: b}); else if (a == 'frames') { const r = b.getBoundingClientRect(); frameMenu(r.right - 210, r.top - 330); } else if (RUN[a]) RUN[a](); });
  el.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
  q('.st-file').onchange = e => { const l = [...e.target.files]; e.target.value = ''; importFiles(l); };
  el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }); el.addEventListener('drop', e => { if (e.dataTransfer.files.length) { e.preventDefault(); importFiles(e.dataTransfer.files); } });
  const top = () => root.lastElementChild === el, typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && e.target.type != 'range';
  function pasted(e) { if (!top() || typing(e)) return; const f = [...(e.clipboardData && e.clipboardData.files || [])]; e.preventDefault(); e.stopPropagation(); if (clip) paste(); else if (f.length) importFiles(f); }
  function keyup(e) { if (e.code == 'Space') { pan = false; cursor(); } }
  function keys(e) {
    if (!top() || H.popOpen()) return; const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), go = fn => { e.preventDefault(); e.stopPropagation(); fn(); };
    if (e.key == 'Tab') { const all = [...el.querySelectorAll('button, input, select, textarea, [tabindex="0"]')].filter(x => !x.disabled && x.offsetParent), i = all.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i == all.length - 1) go(() => all[e.shiftKey ? all.length - 1 : 0].focus()); return; }
    if (typing(e)) return;
    if (mod) { const a = {z: e.shiftKey ? RUN.redo : RUN.undo, y: RUN.redo, c: () => act('copy'), x: () => act('cut'), a: () => { setTool('select'); st.sel = {x: 0, y: 0, w: st.doc.w, h: st.doc.h}; renderSel(); paintSoon(); }, d: () => frameAct('copy'), '=': RUN.in, '+': RUN.in, '-': RUN.out, s: finish, '0': fit}[k]; if (a) go(a); return; }
    if (e.code == 'Space') { go(() => { pan = true; cv.style.cursor = 'grab'; }); return; }
    if (e.key == 'Escape') { go(() => { if (st.pts.length) endPoly(false); else if (st.playing) stop(); else if (st.sel) { st.sel = null; st.float = null; renderSel(); paintSoon(); } else if (st.tool == 'text') setTool('pencil'); else cancel(); }); return; }
    if (e.key == 'Enter') { if (st.pts.length) go(() => endPoly(true)); else if (!e.target.closest('button,[role=option]') || e.target.classList.contains('st-fr')) go(play); return; }
    if (k == 'delete' || k == 'backspace') { go(() => e.target.classList.contains('st-fr') ? frameAct('del') : act('del')); return; }
    const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
    if (d) { if (e.target.classList.contains('st-fr') && d[0]) { go(() => { goTo(st.f + d[0]); const x = el.querySelectorAll('.st-fr')[st.f]; if (x) x.focus(); }); return; } const s = e.shiftKey ? 8 : 1; if (st.tool == 'text' && st.text.at) go(() => { st.text.at = {x: st.text.at.x + d[0] * s, y: st.text.at.y + d[1] * s}; textLive(); }); else if (st.sel && usable()) go(() => landed(lifted(), {...st.sel, x: st.sel.x + d[0] * s, y: st.sel.y + d[1] * s})); else if (st.tool == 'move' && usable()) go(() => commit(setCel(P.shift(px(), st.doc.w, st.doc.h, d[0] * s, d[1] * s)))); return; }
    const tl = TOOLS.find(t => t[3].toLowerCase() == k); if (tl) { go(() => setTool(tl[0])); return; }
    const a = {',': RUN.prev, '.': RUN.next, '[': () => { st.size = Math.max(1, st.size - 1); renderOpts(); paintSoon(); }, ']': () => { st.size = Math.min(64, st.size + 1); renderOpts(); paintSoon(); }, '+': RUN.in, '=': RUN.in, '-': RUN.out, '0': fit, '#': RUN.grid, n: () => frameAct('add'), d: () => frameAct('copy'), u: RUN.onion, x: () => { [st.color, st.color2] = [st.color2, st.color]; renderColour(); renderOpts(); }}[k]; if (a) go(a);
  }
  document.addEventListener('keydown', keys, true); document.addEventListener('keyup', keyup); document.addEventListener('paste', pasted, true);
  const ro = new ResizeObserver(() => { if (st.fitted !== false) fit(); else paintSoon(); }); ro.observe(view);
  function refresh() { q('.st-size').textContent = `${st.doc.w} × ${st.doc.h}`; q('[data-a=undo]').disabled = !st.undo.length; q('[data-a=redo]').disabled = !st.redo.length; q('[data-a=grid]').classList.toggle('on', st.grid); renderColour(); renderLayers(); renderStrip(); renderSel(); paintSoon(); }
  setTool('pencil'); refresh(); fit();
  if (o.files) importFiles(o.files);
  return {close, state: st, importFiles, commit};
}

/* ---------------- code for display libraries ---------------- */
const MONEY = n => n < 1024 ? n + ' bytes' : (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
function openCode(o) {
  const C = window.EpixoCode, many = o.frames.length > 1, KEY = 'epixo.codeFor'; let t = ''; try { t = localStorage.getItem(KEY) || ''; } catch (e) {}
  const fits = C.targetFor(o.board); if (!C.TARGETS[t] || C.TARGETS[fits].kind == 'ink' || C.TARGETS[t].kind == 'ink') t = fits;
  const limited = P.paletteFor(o.board), few = P.usedIn(o.frames.map(f => f.px), 3) < 3, s = {name: E.ident(o.name).toLowerCase(), dither: few ? 'none' : 'floyd', invert: false, clear: false, mono: limited == 'mono', swap: false, low: false, inks: limited || 'mono'}; let r = null, at = 0;
  const m = modal(`<div class="sheet st-code"><div class="sheet-h"><div class="grow"><h2>Code</h2></div>${xBtn}</div><div class="sheet-b"><div class="st-kinds st-targets" role="radiogroup" aria-label="Library">${Object.entries(C.TARGETS).map(([k, v]) => `<button role="radio" data-t="${k}"><b>${v.n}</b><small>${v.about}</small></button>`).join('')}</div>
    <div class="st-codeside"><div class="st-codeset"></div><div class="st-use"><pre></pre></div><div class="st-files" role="tablist"></div><pre class="st-src" tabindex="0"></pre></div></div>
    <div class="sheet-f"><div class="status" role="status"></div><button class="btn2" id="ccCopy">${ico(I.copy)}Copy</button><button class="primary" id="ccGo">${ico(I.dl)}Download</button></div></div>`), f = x => m.el.querySelector(x);
  const build = () => {
    const kind = C.TARGETS[t].kind, one = kind == 'mono' || kind == 'either' && s.mono;
    r = C.make(t, o.frames, o.w, o.h, {...s, back: o.bg, loops: o.loops || 0, frame: o.frame || 0, inks: P.PALETTES[s.inks][1], dither: one || kind == 'ink' ? s.dither : 'none', mono: t == 'esphome' ? s.mono : one});
    at = 0; showFile(); f('.st-use pre').textContent = r.use; const size = one ? Math.ceil(o.w / 8) * o.h : kind == 'ink' ? Math.ceil(o.w / 8) * o.h * (P.PALETTES[s.inks][1].length - 1) : o.w * o.h * 2; f('.status').textContent = r.one ? 'E-paper shows the frame you have open' : `${o.w} × ${o.h}, ${many ? o.frames.length + ' frames, ' : ''}${r.size ? MONEY(r.size) : 'up to ' + MONEY(size * (kind == 'ink' ? 1 : o.frames.length))}`;
  };
  function showFile() { const x = r.files[at]; f('.st-files').innerHTML = r.files.map((y, i) => `<button role="tab" data-f="${i}" class="${i == at ? 'on' : ''}" aria-selected="${i == at}">${esc(y.name)}</button>`).join(''); f('.st-src').textContent = x.text ? x.text.length > 6000 ? x.text.slice(0, 6000) + '\n…' : x.text : 'This file is a picture. Download it to use it.'; f('#ccCopy').disabled = !x.text; f('.st-files').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { at = +b.dataset.f; showFile(); }); }
  function settings() {
    const kind = C.TARGETS[t].kind, one = kind == 'mono' || (kind == 'either' || t == 'esphome') && s.mono, clearable = !many && (kind == 'colour' || kind == 'epixo' || kind == 'mono' && t != 'flipper') && o.frames[0].px.some((v, i) => i % 4 == 3 && v < 128), box = f('.st-codeset');
    box.innerHTML = `<div class="frow"><span class="lbl">Name</span><input class="fld" id="ccN" value="${esc(s.name)}" maxlength="40" spellcheck="false" aria-label="Name in code"></div>` + (kind == 'either' || t == 'esphome' ? tog('ccM', 'One colour', s.mono) : '') + (kind == 'ink' ? pickF('ccI', 'Inks', Object.entries(P.PALETTES).map(([k, v]) => [k, v[0]]), s.inks) : '') + (one && t != 'esphome' || kind == 'ink' ? pickF('ccD', 'Dots', Object.entries(P.DITHERS), s.dither) : '') + (one && t != 'esphome' ? tog('ccV', 'Invert', s.invert) : '') + (clearable ? tog('ccC', 'Keep clear parts', s.clear) : '') + (kind == 'either' && !one ? tog('ccS', 'Swap byte order', s.swap) : '') + (t == 'bytes' && one ? tog('ccL', 'Lowest bit first', s.low) : '');
    f('#ccN').onchange = e => { s.name = E.ident(e.target.value).toLowerCase(); e.target.value = s.name; build(); };
    for (const [id, k] of [['#ccI', 'inks'], ['#ccD', 'dither']]) { const x = f(id); if (x) x.onchange = () => { s[k] = x.value; build(); }; }
    wireToggles(box, (k, on) => { s[{ccM: 'mono', ccV: 'invert', ccC: 'clear', ccS: 'swap', ccL: 'low'}[k]] = on; if (k == 'ccM') settings(); build(); });
  }
  const pick = k => { t = k; m.el.querySelectorAll('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t == t); b.setAttribute('aria-checked', b.dataset.t == t); }); settings(); build(); };
  m.el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { pick(b.dataset.t); try { localStorage.setItem(KEY, t); } catch (e) {} });
  pick(t); f('[data-t].on').scrollIntoView({block: 'nearest'});
  f('#ccCopy').onclick = () => H.copyText(r.files[at].text, 'Copied');
  f('#ccGo').onclick = async () => {
    const st2 = f('.status'), data = async x => x.png ? png(x.png.px, x.png.w, x.png.h) : x.bytes || x.text;
    try { if (r.files.length == 1) { await saveFile(r.files[0].name, new Blob([await data(r.files[0])]), st2); return; } const z = new JSZip(); for (const x of r.files) z.file(x.name, await data(x)); z.file('how-to-use.txt', r.use + '\n'); await saveFile(r.files[0].name.replace(/\.\w+$/, '') + '_code.zip', await z.generateAsync({type: 'blob'}), st2); } catch (e) { st2.textContent = 'The files could not be made. ' + (e.message || ''); }
  };
}

/* ---------------- from a widget to a drawing ---------------- */
function docOf(w) {
  if (w.image) {
    const s = E.pictureSource(w.image.src); if (s.error) throw new Error(s.error);
    const n = w.type == 'animation' ? clamp(w.frames || 1, 1, P.LIMITS.frames) : 1, fh = Math.floor(s.h / n), ms = w.type == 'animation' ? E.stepTimes(w.times, n) : [100], cut = x => Array.from({length: n}, (_, i) => Uint8ClampedArray.from(x.rgba.subarray(i * fh * s.w * 4, (i + 1) * fh * s.w * 4)));
    if (w.layers) { const l = w.layers.map(x => ({...x, s: E.pictureSource(x.src)})); if (l.length && l.every(x => !x.s.error && x.s.w == s.w && x.s.h == s.h)) { const d = P.blank(s.w, fh, n); d.loops = w.loops || 0; d.layers = l.map((x, i) => ({id: 'w' + i, name: x.name, hidden: !!x.hidden, locked: !!x.locked, opacity: x.opacity})); l.forEach((x, i) => cut(x.s).forEach((p, f) => { d.frames[f].cels['w' + i] = p; d.frames[f].ms = ms[f]; })); return d; } }
    return P.fromFrames(s.w, fh, cut(s).map((px, i) => ({px, ms: ms[i]})), w.loops || 0);
  }
  const f = w.type == 'animation' ? E.goodFrames(w) : null; if (f) return P.fromFrames(f.w, f.h, f.order.map((k, i) => ({px: E.picPixels(f.pics[k]), ms: f.ms[i]})), f.loops);
  const p = E.goodPicture(w); return p ? P.fromFrames(p.w, p.h, [{px: E.picPixels(p), ms: 100}]) : P.blank(w.w, w.h);
}
return {open, openCode, docOf, blank: P.blank};
};
