const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('ycai', {
  platform: process.platform,
  version: '1.0.0',
});
