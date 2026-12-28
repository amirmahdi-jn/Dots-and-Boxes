export const friendsStyles = `
.friend-add-overlay{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.62)}
.friend-add-overlay.hidden{display:none!important}
.friend-add-dialog{width:min(100%,460px);min-height:min(520px,calc(100dvh - 36px));display:flex;flex-direction:column;overflow:hidden;border:4px solid #171a2c;border-radius:32px;background:#202137;box-shadow:0 12px 35px #0008}
.friend-add-header{height:78px;min-height:78px;position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border:3px solid #24213b;border-radius:25px;background:#906eae;color:#fff}
.friend-add-header button{width:48px;height:54px;display:grid;place-items:center;border:0;background:transparent;color:#fff;padding:0}
.friend-add-header button svg{width:40px;height:40px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.friend-add-header button:disabled{opacity:.32;cursor:not-allowed}
.friend-add-header button:not(:disabled){opacity:1}
.friend-add-header h2{position:absolute;left:70px;right:70px;top:50%;transform:translateY(-50%);margin:0;text-align:center;font-size:clamp(23px,6vw,34px);font-weight:900;color:#fff}
.friend-add-content{flex:1;display:flex;flex-direction:column;justify-content:flex-start;align-items:center;padding:clamp(28px,6vh,60px) 22px 26px;gap:20px}
.friend-add-description{margin:0;color:#fff;text-align:right;direction:rtl;font-size:clamp(16px,4.3vw,23px);line-height:1.85;font-weight:500}
.friend-add-form{width:100%;margin-top:8px}
.friend-add-input{width:100%;height:66px;box-sizing:border-box;border:0;border-radius:38px;padding:0 24px;background:#30303e;color:#fff;text-align:center;direction:rtl;font:inherit;font-size:clamp(20px,5vw,30px);outline:none}
.friend-add-input::placeholder{color:#aaa9b4;opacity:1}
.friend-add-input:focus{box-shadow:0 0 0 2px #a987c7}
.friend-add-error{min-height:22px;margin:10px 8px 0;color:#ff737e;text-align:center;font-size:14px}
.friend-add-error:empty{display:none}
.friend-identity{border:0;background:transparent;color:inherit;padding:0;text-align:left;cursor:pointer}
.friend-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;flex:0 0 48px}
.friend-row-actions{display:flex;align-items:center;justify-content:flex-start;gap:6px;direction:rtl;text-align:right}
.friend-row-actions .friend-presence{direction:rtl;flex-direction:row;justify-content:flex-start;text-align:right}
.friend-presence{display:inline-flex;align-items:center;gap:5px;color:#111;font-size:12px;font-weight:700;white-space:nowrap}
.friend-presence-dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex:0 0 7px}
.friend-presence.online .friend-presence-dot{background:#20b34b}
.friend-presence.offline .friend-presence-dot{background:#e53935}
.private-chat-presence{font-size:11px}
.private-chat-presence .friend-presence-dot{width:6px;height:6px;flex-basis:6px}
.friend-pending-label{color:#222;font-size:12px;font-weight:800}
.private-chat-screen{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;min-height:0;background:#dce8e7}
.private-chat-screen.hidden{display:none!important}
.private-chat-header{min-height:68px;display:flex;align-items:center;gap:12px;padding:8px 12px;background:#1766a8;color:#fff;direction:rtl}
.private-chat-back{width:42px;height:42px;display:grid;place-items:center;border:0;background:transparent;color:#fff;padding:0;flex:0 0 42px}
.private-chat-back svg{width:34px;height:34px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.private-chat-menu{width:36px;height:42px;display:flex;align-items:center;justify-content:center;gap:4px;flex:0 0 36px}
.private-chat-menu i{width:7px;height:7px;border-radius:50%;background:#ffcc46;display:block}
.private-chat-identity{display:flex;align-items:center;gap:9px;flex:1;min-width:0}
.private-chat-avatar{width:43px;height:43px;border-radius:50%;object-fit:cover;border:2px solid #fff}
.private-chat-name-wrap{display:flex;align-items:center;gap:6px;font-size:17px;min-width:0}
.private-chat-name-wrap strong{font-size:17px;line-height:1.2}
.private-chat-badge{display:inline-flex;align-items:center;line-height:1}
.private-chat-badge svg{width:17px;height:17px;display:block}
.private-chat-lights{display:flex;gap:5px}
.private-chat-lights i{width:8px;height:8px;border-radius:50%;background:#ffcc46}
.private-chat-date{align-self:center;position:relative;z-index:1;margin:4px auto 10px;padding:0;background:transparent;border:0;border-radius:0;color:#fff;font-size:14px;font-weight:800;text-align:center;text-shadow:0 1px 3px #000,0 1px 8px #000;white-space:nowrap;pointer-events:none}
.private-chat-messages{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:9px;padding:8px 12px;background-image:url("assets/private-chat-wallpaper.png");background-position:center;background-size:cover;background-repeat:no-repeat}
.private-message{max-width:82%;padding:8px 11px 5px;border-radius:13px;box-shadow:0 1px 2px #0002;color:#171717;overflow-wrap:anywhere}
.private-message.mine{align-self:flex-start;background:#d5f5c7}
.private-message.theirs{align-self:flex-end;background:#fff2b8}
.private-message-body{white-space:pre-wrap;line-height:1.65}
.private-message-time{display:block;margin-top:3px;text-align:left;font-size:10px;color:#65716a}
.private-chat-compose{position:relative;display:flex;flex-direction:row;direction:ltr;gap:7px;padding:10px;background:#101010}
.private-chat-compose input,.private-chat-compose textarea{flex:1;min-width:0;border:0;border-radius:22px;padding:11px 15px;background:#fff;color:#111;outline:none}
.private-chat-compose button{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;border:0;border-radius:50%;background:#159bd0;color:#fff;padding:0}
.private-chat-compose .private-chat-media-button{background:#626262}
.private-chat-compose .private-chat-media-button:disabled{opacity:.45}
.private-chat-compose input,.private-chat-compose textarea{direction:rtl}
.private-chat-compose textarea{box-sizing:border-box;min-height:44px;max-height:120px;resize:none;overflow-y:hidden;border:0;border-radius:22px;padding:11px 15px;background:#fff;color:#111;outline:none;font:inherit;line-height:1.55;white-space:pre-wrap}
.private-chat-new-messages{position:absolute;z-index:10;bottom:76px;left:50%;transform:translateX(-50%);width:auto!important;height:34px!important;min-height:34px;padding:0 15px!important;border-radius:18px!important;background:#1766a8!important;color:#fff!important;font-size:12px;font-weight:800;box-shadow:0 2px 8px #0004}
.private-chat-new-messages[hidden]{display:none!important}
.private-chat-typing{display:none;align-items:center;gap:3px;margin-inline-start:5px;direction:ltr}
.private-chat-typing.active{display:inline-flex}
.private-chat-typing:before,.private-chat-typing:after{content:""}
.private-chat-typing:before,.private-chat-typing:after,.private-chat-typing{ }
.private-chat-typing{font-size:0}
.private-chat-typing:before{width:5px;height:5px;border-radius:50%;background:#fff;box-shadow:8px 0 #fff,16px 0 #fff;animation:privateTypingDots 1s infinite ease-in-out}
@keyframes privateTypingDots{0%,60%,100%{opacity:.35;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
.private-message-pending{opacity:.65}
.private-message-failed{outline:1px solid #e34b4b}
.private-message-retry{display:block;margin-top:5px;padding:3px 8px;border:0;border-radius:8px;background:#d83b3b;color:#fff;font-size:11px}
.private-chat-file-input{display:none!important}
.private-chat-recording{display:none;align-items:center;gap:8px;color:#fff;font-size:12px;min-width:0;flex:1}
.private-chat-recording.active{display:flex}
.private-chat-compose.voice-mode > #privateChatVoiceButton,.private-chat-compose.voice-mode > #privateChatImageButton,.private-chat-compose.voice-mode > #privateChatInput,.private-chat-compose.voice-mode > button[type="submit"]{display:none!important}
.private-image-upload-status{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;background:#159bd0;color:#fff;padding:0}
.private-image-upload-status.hidden{display:none!important}
.private-image-upload-ring{position:absolute;inset:2px;border:3px solid #ffffff55;border-top-color:#fff;border-radius:50%;animation:private-image-upload-spin .8s linear infinite}
.private-image-upload-icon{position:relative;z-index:1;font-size:23px;line-height:1;font-weight:700}
.private-image-upload-status.failed{background:#d68a20}
.private-image-upload-status.failed .private-image-upload-ring{display:none}
@keyframes private-image-upload-spin{to{transform:rotate(360deg)}}
.private-chat-recording span{white-space:nowrap}
.private-chat-recording button{width:36px;height:36px;flex:0 0 36px;background:#555}
.private-chat-compose.voice-mode{min-height:64px}
.private-chat-recording{width:100%;gap:9px}
.private-chat-recording .private-recording-status{flex:1;min-width:0;direction:rtl}
.private-chat-recording .private-recording-preview{display:none}
.private-chat-recording .private-recording-stop{background:#d98a20}
.private-chat-recording .private-recording-send{background:#159b55}
.private-chat-recording .private-recording-cancel{background:#c92f43}
.private-chat-recording .private-recording-stop svg,.private-chat-recording .private-recording-send svg,.private-chat-recording .private-recording-cancel svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.private-chat-recording .private-recording-send{order:3;background:#159b55}
.private-chat-recording .private-recording-cancel{order:2;background:#c92f43}
.private-recording-player{display:flex;align-items:center;gap:7px;flex:1;min-width:0;direction:ltr}
.private-recording-play{width:36px!important;height:36px!important;flex:0 0 36px!important;background:transparent!important;padding:0!important}
.private-recording-play svg{width:27px;height:27px;stroke:#fff;fill:none}
.private-recording-progress{flex:1;min-width:35px;width:100%;accent-color:#20df62}
.private-recording-speed-wrap{position:relative;flex:0 0 36px}
.private-recording-menu{width:36px!important;height:36px!important;background:transparent!important;padding:0!important}
.private-recording-menu svg{width:23px;height:23px;stroke:#000;fill:#000;stroke-width:2.5}
.private-recording-speed-menu{position:absolute;z-index:20;right:0;bottom:44px;display:flex;flex-direction:column;min-width:66px;padding:5px;border-radius:9px;background:#252525;box-shadow:0 3px 12px #0008}
.private-recording-speed-menu[hidden]{display:none!important}
.private-recording-speed-option{width:100%!important;height:30px!important;min-height:30px;flex:auto!important;border-radius:6px!important;background:transparent!important;color:#fff!important;font-size:12px}
.private-image-viewer .private-image-viewer-close{position:absolute;top:16px;right:16px;width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;background:#e32636;color:#fff;padding:0;box-shadow:0 2px 10px #0008}
.private-image-viewer .private-image-viewer-close::before,.private-image-viewer .private-image-viewer-close::after{display:none}
.private-image-viewer .private-image-viewer-close svg{width:23px;height:23px;stroke:#fff;stroke-width:2.6;stroke-linecap:round;fill:none}
.private-image-viewer button{width:48px;height:48px;display:grid;place-items:center;background:#e32636;color:#fff;border:2px solid #fff;font-size:0;font-weight:900;line-height:1;box-shadow:0 2px 10px #0008}
.private-image-viewer button::before,.private-image-viewer button::after{content:"";position:absolute;width:23px;height:3px;border-radius:3px;background:#fff}
.private-image-viewer button::before{transform:rotate(45deg)}
.private-image-viewer button::after{transform:rotate(-45deg)}
.private-message-meta{display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;justify-content:flex-start;gap:5px;margin-top:3px;direction:ltr;white-space:nowrap;min-width:max-content}
.private-message-meta>*{flex:0 0 auto;white-space:nowrap}
.private-message-time{margin:0}
.private-message-receipt{font-size:11px;line-height:1;color:#87918b;letter-spacing:-3px;padding-right:2px}
.private-message-receipt.read{color:#1688e8}
.private-message-media-image{display:block;max-width:min(65vw,280px);max-height:320px;border-radius:9px;object-fit:contain;cursor:zoom-in}
.private-message-audio{display:flex;align-items:center;gap:8px;min-width:180px;max-width:260px;direction:ltr}
.private-message-audio button{border:0;border-radius:50%;width:32px;height:32px;background:#555;color:#fff;flex:0 0 32px}
.private-message-audio input[type=range]{width:100%;min-width:45px}
.private-message-audio select{max-width:58px;border:0;border-radius:8px;background:#eee;color:#222;font-size:11px}
.private-message-deleted{color:#777;font-style:italic}
.private-chat-unread{display:inline-flex;min-width:18px;height:18px;align-items:center;justify-content:center;padding:0 5px;border-radius:20px;background:#8b5cf6;color:#fff;font-size:11px;font-weight:800;margin-inline-start:6px}
.private-image-viewer{position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:#000f;overflow:hidden;touch-action:none}
.private-image-viewer.hidden{display:none}
.private-image-viewer img{max-width:100%;max-height:100%;object-fit:contain;transform-origin:center;user-select:none;-webkit-user-drag:none}
.private-image-viewer button{position:absolute;top:16px;right:16px;width:42px;height:42px;border:0;border-radius:50%;background:#ffffff30;color:#fff;font-size:28px}
.private-chat-compose button svg{width:24px;height:24px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.friend-request-actions button{display:inline-flex;align-items:center;justify-content:center;padding:0;line-height:1}
.friend-request-actions button svg{width:22px;height:22px;display:block;stroke:#fff;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;fill:none}
.private-recording-visualizer{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:3px;height:28px;min-width:36px;direction:ltr}
.private-recording-visualizer i{display:block;width:3px;height:7px;border-radius:4px;background:#8b5cf6;animation:private-recording-wave .55s ease-in-out infinite alternate;transform-origin:center}
.private-recording-visualizer i:nth-child(2n){animation-delay:.12s}
.private-recording-visualizer i:nth-child(3n){animation-delay:.24s}
.private-recording-visualizer i:nth-child(4n){animation-delay:.32s}
@keyframes private-recording-wave{from{transform:scaleY(.45)}to{transform:scaleY(1.7)}}
.private-recording-timer{direction:ltr;text-align:left;text-align-last:left;font-variant-numeric:tabular-nums;min-width:42px;margin-right:auto;color:#fff;font-size:12px;font-weight:700}
.private-recording-progress{accent-color:#8b5cf6!important;direction:ltr}
.private-message-audio input[type=range]{accent-color:#8b5cf6;direction:ltr}
.private-message-audio-play{display:grid;place-items:center;padding:0;background:transparent!important;color:#fff!important}
.private-message-audio-play svg{width:26px;height:26px;stroke:#fff}
.private-image-upload-bubble{width:max-content;max-width:min(70vw,300px)}
.private-image-upload-media{position:relative;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;border-radius:10px;min-width:90px;min-height:90px;background:#161b22}
.private-image-upload-media .private-message-media-image{display:block;max-width:min(65vw,280px);max-height:320px;opacity:.88;filter:saturate(.9)}
.private-image-upload-action{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;display:grid!important;place-items:center!important;border:0!important;border-radius:10px!important;background:transparent!important;padding:0!important;cursor:pointer}
.private-image-upload-glass{position:relative;width:58px;height:58px;display:grid;place-items:center;border:1px solid #ffffff80;border-radius:50%;background:#ffffff30;backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);box-shadow:0 3px 18px #0004}
.private-image-upload-glass svg{position:relative;z-index:2;width:28px;height:28px;stroke:#fff}
.private-image-upload-ring{position:absolute;inset:-4px;border:3px solid #ffffff55;border-top-color:#fff;border-right-color:#fff;border-radius:50%;animation:private-image-upload-spin .85s linear infinite}
.private-image-upload-action.failed .private-image-upload-glass{background:#ffffff35}
.private-image-upload-action.failed .private-image-upload-ring{display:none}
.private-chat-recording .private-recording-status{direction:rtl;flex:0 0 auto;min-width:max-content}
.private-chat-recording .private-recording-timer{margin:0 auto 0 0}
.private-recording-visualizer i{background:#8b5cf6;animation-direction:alternate}
.private-recording-progress{accent-color:#8b5cf6!important}
.private-message-audio{position:relative}
.private-message-audio input[type=range]{accent-color:#8b5cf6;direction:ltr}
.private-message-audio-speed-wrap{position:relative;flex:0 0 36px}
.private-message-audio-speed{width:36px!important;height:36px!important;min-height:36px!important;background:transparent!important;padding:0!important}
.private-message-audio-speed svg{width:23px;height:23px;stroke:#000!important;fill:#000!important;stroke-width:2.5}
.private-message-audio-speed svg circle{fill:#000!important;stroke:#000!important}
.private-message-audio-speed-wrap .private-recording-speed-menu{right:0;bottom:40px}
.private-message-audio-speed-wrap .private-recording-speed-option{width:100%!important;height:30px!important;min-height:30px!important;background:transparent!important;color:#fff!important}
.private-message-audio-play{background:transparent!important}
.private-message-audio-play .private-audio-chat-icon{width:28px;height:28px;display:block}

.private-chat-recording .private-recording-menu svg{stroke:#fff!important;fill:#fff!important}
.private-chat-recording .private-recording-menu svg circle{fill:#fff!important;stroke:#fff!important}
.private-message-meta{justify-content:flex-start!important;direction:ltr!important}
.private-message-meta .private-message-time{order:1}
.private-message-meta .private-message-receipt{order:2}
.private-message-meta .private-message-edited{order:3;flex:0 0 auto;white-space:nowrap}
.private-message.theirs .private-message-meta:has(.private-message-edited) .private-message-time{display:inline!important;width:auto!important;margin-inline-start:0!important}

.private-recording-player .private-recording-menu svg{fill:#000!important;stroke:#000!important}
.private-recording-visualizer{direction:ltr!important;flex-direction:row-reverse!important}
.private-recording-visualizer i{animation-direction:alternate-reverse!important}
.private-recording-progress{direction:ltr!important;transform:none!important}
.private-message{position:relative}
.private-message-action-menu{
 position:absolute;z-index:80;top:50%;right:auto;bottom:auto;
 display:flex;flex-direction:column;align-items:stretch;
 width:112px;min-width:112px;box-sizing:border-box;
 padding:5px;border-radius:11px;background:#202020;color:#fff;
 box-shadow:0 5px 18px #0005;direction:rtl;text-align:right;
 opacity:0;transform:translateY(-50%) translateX(5px);
 transition:opacity .12s ease,transform .12s ease
}
.private-message-action-menu.mine-menu{right:calc(100% + 8px);left:auto;direction:ltr;text-align:left}
.private-message-action-menu.theirs-menu{left:calc(100% + 8px);right:auto;direction:rtl;text-align:right}
.private-message-action-menu.mine-menu .private-message-action-item,.private-message-action-menu.theirs-menu .private-message-action-item{direction:rtl;justify-content:flex-start;text-align:right}
.private-message-action-menu.visible{opacity:1;transform:translateY(-50%) translateX(0)}
.private-message-action-item{width:100%;height:34px;min-height:34px;box-sizing:border-box}
.private-message-action-menu.visible{opacity:1;transform:translateY(-50%) translateX(0)}
.private-message-action-item{
 width:100%;height:39px;min-height:39px;display:flex;flex-direction:row;
 align-items:center;justify-content:flex-start;gap:6px;padding:0 7px;
 border:0;border-radius:7px;background:transparent;color:#fff;
 font:inherit;font-size:12px;font-weight:700;text-align:right;direction:rtl
}
.private-message-action-item svg{width:17px;height:17px;flex:0 0 17px}
.private-message-action-item.delete svg{color:#ff4545}
.private-message-action-item.edit svg{color:#ffd43b}
.private-message-action-item.reply svg{color:#36a9ff}
.private-message-action-item:disabled{opacity:.42}
.private-message-action-item:not(:disabled):active{background:#ffffff18}
.private-chat-action-bar{
 width:100%;box-sizing:border-box;display:flex;align-items:center;gap:10px;
 padding:7px 10px;background:#202020;border-right:4px solid #ffd43b;color:#fff;
 direction:rtl;text-align:right
}
.private-chat-action-bar[hidden]{display:none!important}
.private-chat-action-content{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}
.private-chat-action-content strong{font-size:12px;color:#a855f7}
.private-chat-action-content span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#ddd}
.private-chat-action-close{width:36px!important;height:36px!important;flex:0 0 36px!important;display:grid!important;place-items:center!important;border:0!important;border-radius:50%!important;background:#ec4899!important;color:#fff!important;font-size:25px!important;font-weight:800!important;line-height:1}
.private-message-reply-preview{
 display:flex;flex-direction:column;gap:2px;margin:0 0 6px;padding:4px 8px;
 border-right:3px solid #2196d2;border-radius:4px;background:#0000000c;
 direction:rtl;text-align:right
}
.private-message-reply-preview strong{font-size:11px;color:#1676a8}
.private-message-reply-preview span{font-size:11px;color:#555;overflow-wrap:anywhere}
.private-message-meta{display:flex;align-items:center;justify-content:flex-start;gap:5px;direction:ltr;text-align:left}
.private-message-edited{font-size:9px;color:#65716a;white-space:nowrap}
.private-message-deleted{display:flex;align-items:center;gap:6px;padding:4px 7px;border-radius:7px;background:#777;color:#fff;font-style:italic;font-size:12px}
.private-message-deleted svg{width:18px;height:18px;flex:0 0 18px;stroke:#fff}

/* Reply/edit preview floats above the composer and never participates in its flex layout. */
.private-chat-compose.action-mode .private-chat-action-bar{
 position:absolute!important;
 left:10px!important;
 right:10px!important;
 bottom:calc(100% - 1px)!important;
 width:auto!important;
 flex:none!important;
 order:initial!important;
 z-index:40!important;
}
.private-chat-compose.action-mode{flex-wrap:nowrap!important}
.private-chat-compose.action-mode > #privateChatVoiceButton,
.private-chat-compose.action-mode > #privateChatImageButton{display:grid!important}
.private-message-action-menu{width:112px;min-width:112px;}


.chat-menu-trigger{position:relative;cursor:pointer;border:0;padding:0;background:transparent}
.chat-status-lights.chat-menu-trigger{width:30px;height:42px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;flex:0 0 30px}
.chat-status-lights.chat-menu-trigger i{width:8px;height:8px;display:block;border-radius:50%;background:#ffcc46}
.chat-options-menu{position:absolute;z-index:5000;top:calc(100% + 5px);right:0;min-width:190px;padding:7px;background:#fff;border:1px solid #e5e7eb;border-radius:10px;box-shadow:0 8px 24px #0003;direction:rtl;text-align:right;display:flex;flex-direction:column;gap:2px}
.chat-options-menu[hidden]{display:none!important}
.chat-options-item{width:100%;min-height:42px;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:8px 10px;border:0;border-radius:7px;background:#fff;color:#111;text-align:right;direction:rtl;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.chat-options-item:hover{background:#f3f4f6}
.chat-options-item svg{width:22px;height:22px;flex:0 0 22px}
.private-chat-header{position:relative}
.private-chat-options-menu{top:calc(100% - 1px);right:8px}
.private-message.theirs .private-message-meta{justify-content:flex-end!important;direction:rtl!important;text-align:right!important}
.private-message.theirs .private-message-time{text-align:right!important}
/* Incoming private-message timestamps: align the time to the right edge. */
.private-message.theirs .private-message-meta{width:100%!important;justify-content:flex-start!important;direction:rtl!important;text-align:right!important}
.private-message.theirs .private-message-time{display:block!important;width:100%!important;text-align:right!important;direction:rtl!important;margin-inline-start:auto!important}
/* Three-color indicators for both chat headers. */
.private-chat-menu-trigger i:nth-child(1),.chat-menu-trigger i:nth-child(1){background:#20df62!important}
.private-chat-menu-trigger i:nth-child(2),.chat-menu-trigger i:nth-child(2){background:#ffd43b!important}
.private-chat-menu-trigger i:nth-child(3),.chat-menu-trigger i:nth-child(3){background:#f04459!important}
/* Custom voice-preview slider: avoid mobile native range thumb offset. */
.private-recording-progress{
  -webkit-appearance:none!important;
  appearance:none!important;
  writing-mode:horizontal-tb!important;
  direction:ltr!important;
  box-sizing:border-box!important;
  height:24px!important;
  min-height:24px!important;
  padding:0!important;
  margin:0!important;
  border:0!important;
  border-radius:0!important;
  background:transparent!important;
  accent-color:transparent!important;
  touch-action:pan-y;
}
.private-recording-progress::-webkit-slider-runnable-track{
  height:6px;
  border-radius:999px;
  background:linear-gradient(to right,#8b5cf6 0%,#8b5cf6 var(--voice-progress,0%),#eee var(--voice-progress,0%),#eee 100%);
}
.private-recording-progress::-webkit-slider-thumb{
  -webkit-appearance:none;
  appearance:none;
  width:20px;
  height:20px;
  margin-top:-7px;
  border:0;
  border-radius:50%;
  background:#8b5cf6;
  box-shadow:none;
}
.private-recording-progress::-moz-range-track{
  height:6px;
  border:0;
  border-radius:999px;
  background:#eee;
}
.private-recording-progress::-moz-range-progress{
  height:6px;
  border:0;
  border-radius:999px;
  background:#8b5cf6;
}
.private-recording-progress::-moz-range-thumb{
  width:20px;
  height:20px;
  border:0;
  border-radius:50%;
  background:#8b5cf6;
  box-shadow:none;
}

/* Clearly mark the active voice playback speed in both speed menus. */
.private-recording-speed-menu{direction:rtl!important}
.private-recording-speed-option{position:relative!important;text-align:right!important;padding-right:24px!important;padding-left:8px!important}
.private-recording-speed-option::before{content:"";position:absolute;right:8px;top:50%;width:9px;height:9px;border-radius:50%;background:transparent;transform:translateY(-50%)}
.private-recording-speed-option.is-selected::before{background:#20df62;box-shadow:0 0 0 1px #20df62}

.private-chat-message-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;border-radius:999px;background:#7c3aed;color:#fff;font-size:10px;font-weight:800;line-height:1;box-sizing:border-box;direction:ltr}
.private-chat-options-menu [hidden]{display:none!important}

/* Reply previews are interactive and jump to the quoted message. */
.private-message-reply-preview{width:100%;box-sizing:border-box;border:0;border-right:3px solid #2196d2;cursor:pointer;font:inherit;color:inherit;}
.private-message-reply-preview:active{background:#00000018;}
.private-message-highlight{outline:2px solid #2196d2;outline-offset:3px;transition:outline-color .2s ease;}

`;
