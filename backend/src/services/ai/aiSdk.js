let aiSdkPromise = null;

function loadAiSdk() {
  if (!aiSdkPromise) {
    aiSdkPromise = import('ai');
  }
  return aiSdkPromise;
}

module.exports = {
  loadAiSdk
};
