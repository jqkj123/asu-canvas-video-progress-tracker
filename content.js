// 创建悬浮球
function createFloatingBall() {
    const ball = document.createElement('div');
    ball.id = 'video-progress-ball';
    ball.innerHTML = '📺';
    ball.title = '点击查看插件信息';
    document.body.appendChild(ball);
    return ball;
}

// 创建通知提示
function createNotification(message, isSuccess = true) {
    const notification = document.createElement('div');
    notification.className = `video-notification ${isSuccess ? 'success' : 'error'}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => {
            // 安全地移除元素
            if (notification.parentNode === document.body) {
                document.body.removeChild(notification);
            }
        }, 500);
    }, 2000);
}

// 添加绿色闪动边框
function addPulseBorder(element) {
    // 如果是iframe，添加边框到iframe
    if (element.tagName === 'IFRAME') {
        element.classList.add('video-detected');
        console.log('已为iframe添加边框:', element);
    } else {
        // 视频元素处理
        let container = element;
        
        // 查找父容器
        let parent = element.parentElement;
        while (parent && !parent.classList.contains('video-js')) {
            parent = parent.parentElement;
        }
        
        if (parent) {
            container = parent;
        }
        
        container.classList.add('video-detected');
        console.log('已为视频添加边框:', container);
    }
}

// 创建保存按钮
function createSaveButton(element) {
    // 确定容器元素
    let container = element;
    
    // 如果是iframe，将按钮添加到iframe旁边
    if (element.tagName === 'IFRAME') {
        // 使用父元素作为容器
        container = element.parentElement;
    } else {
        // 视频元素处理
        let parent = element.parentElement;
        while (parent && !parent.classList.contains('video-js')) {
            parent = parent.parentElement;
        }
        if (parent) {
            container = parent;
        }
    }
    
    // 检查是否已存在保存按钮
    const existingButton = container.querySelector('.video-save-button');
    if (existingButton) {
        return existingButton;
    }
    
    // 创建按钮容器
    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = 'video-buttons-container';
    
    // 确保容器使用相对定位
    container.style.position = 'relative';
    
    // 创建保存按钮
    const saveButton = document.createElement('button');
    saveButton.className = 'video-save-button';
    saveButton.textContent = '保存进度';
    saveButton.title = '保存当前观看进度';
    
    // 创建恢复按钮
    const restoreButton = document.createElement('button');
    restoreButton.className = 'video-restore-button';
    restoreButton.textContent = '恢复进度';
    restoreButton.title = '恢复上次保存的进度';
    
    // 添加按钮到容器
    buttonsContainer.appendChild(saveButton);
    buttonsContainer.appendChild(restoreButton);
    container.appendChild(buttonsContainer);
    
    // 添加保存按钮点击事件
    saveButton.addEventListener('click', () => {
        // 对于iframe，主动请求当前时间
        if (element.tagName === 'IFRAME') {
            // 存储按钮元素，用于稍后显示通知
            const targetButton = saveButton;
            
            // 发送获取当前时间的请求
            try {
                element.contentWindow.postMessage({
                    type: 'GET_CURRENT_TIME',
                    requestId: Date.now()
                }, '*');
                
                // 显示等待消息
                createNotification('正在获取视频进度...', true);
                
                // 设置一个临时事件监听器，等待iframe返回时间信息
                const messageHandler = function(event) {
                    try {
                        const message = event.data;
                        if (message && message.type === 'CURRENT_TIME_RESPONSE') {
                            // 收到时间信息，保存进度
                            if (message.currentTime !== undefined && message.duration !== undefined) {
                                saveIframeVideoProgress(element, message.currentTime, message.duration);
                                createNotification('已保存当前视频观看进度', true);
                            } else {
                                createNotification('无法获取视频进度', false);
                            }
                            
                            // 移除临时事件监听器
                            window.removeEventListener('message', messageHandler);
                        }
                    } catch (error) {
                        console.log('处理时间响应消息时出错:', error);
                    }
                };
                
                // 添加临时事件监听器
                window.addEventListener('message', messageHandler);
                
                // 设置超时处理
                setTimeout(() => {
                    // 如果5秒内没有收到响应，移除监听器并使用保存的数据
                    window.removeEventListener('message', messageHandler);
                    
                    // 尝试使用保存的数据
                    if (iframeVideoMap.has(element)) {
                        const videoData = iframeVideoMap.get(element);
                        if (videoData.lastUpdatedTime > 0) {
                            saveIframeVideoProgress(element, videoData.lastUpdatedTime, videoData.duration || 100);
                            createNotification('已保存上次记录的视频进度', true);
                        } else {
                            createNotification('无法获取视频进度信息', false);
                        }
                    } else {
                        createNotification('无法获取视频进度信息', false);
                    }
                }, 5000);
            } catch (error) {
                console.log('请求视频时间失败:', error);
                createNotification('保存进度失败', false);
            }
        } else {
            // 普通视频元素直接保存
            saveVideoProgress(element);
            createNotification('已保存当前视频观看进度');
        }
    });
    
    // 添加恢复按钮点击事件
    restoreButton.addEventListener('click', () => {
        restoreSpecificVideoProgress(element);
    });
    
    return saveButton;
}

// 获取视频进度 - 同时支持video元素和iframe
function getVideoProgress(element) {
    // 处理iframe
    if (element.tagName === 'IFRAME') {
        // 无法直接访问iframe内容时使用iframe的ID或src作为标识
        return {
            videoSrc: element.src || element.id || 'iframe-' + Date.now(),
            progress: '0%', // 无法获取实际进度
            currentTime: '00:00',
            currentTimeInSeconds: 0,
            duration: 100, // 默认值
            timestamp: Date.now(),
            isIframe: true
        };
    }
    
    // 处理video标签
    if (element.tagName === 'VIDEO') {
        const duration = element.duration;
        const currentTime = element.currentTime;
        
        if (!isNaN(duration) && !isNaN(currentTime) && duration > 0) {
            const progressPercent = (currentTime / duration * 100).toFixed(2) + '%';
            
            // 格式化时间为 MM:SS
            const formatTime = (seconds) => {
                if (isNaN(seconds)) return '00:00';
                const mins = Math.floor(seconds / 60);
                const secs = Math.floor(seconds % 60);
                return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            };
            
            return {
                videoSrc: element.src || element.id || 'video-' + Date.now(),
                progress: progressPercent,
                currentTime: formatTime(currentTime),
                currentTimeInSeconds: currentTime,
                duration: duration,
                timestamp: Date.now(),
                isIframe: false
            };
        }
    }
    
    return null;
}

// 检查扩展API是否可用
function isExtensionContextValid() {
    return typeof chrome !== 'undefined' && 
           chrome.runtime && 
           !!chrome.runtime.id && 
           typeof chrome.storage !== 'undefined' && 
           typeof chrome.storage.local !== 'undefined';
}

// 安全地访问chrome.storage.local.get
function safeStorageGet(key, callback) {
    if (!isExtensionContextValid()) {
        console.error('扩展上下文无效，无法访问存储');
        createNotification('扩展存储访问失败，请刷新页面', false);
        return;
    }
    
    try {
        chrome.storage.local.get(key, callback);
    } catch (error) {
        console.error('访问存储时出错:', error);
        createNotification('存储访问失败', false);
    }
}

// 安全地访问chrome.storage.local.set
function safeStorageSet(data, callback) {
    if (!isExtensionContextValid()) {
        console.error('扩展上下文无效，无法访问存储');
        createNotification('扩展存储访问失败，请刷新页面', false);
        return;
    }
    
    try {
        chrome.storage.local.set(data, callback);
    } catch (error) {
        console.error('设置存储时出错:', error);
        createNotification('存储设置失败', false);
    }
}

// 保存视频进度
function saveVideoProgress(element) {
    // 检查扩展上下文是否有效
    if (!isExtensionContextValid()) {
        console.log('扩展上下文无效，无法保存进度');
        createNotification('扩展已更新或重新加载，请刷新页面', false);
        return;
    }
    
    const progress = getVideoProgress(element);
    if (progress) {
        try {
            safeStorageGet(['videoProgress'], function(result) {
                let progressData = result.videoProgress || [];
                
                // 查找是否已存在该视频的进度记录
                const existingIndex = progressData.findIndex(item => item.videoSrc === progress.videoSrc);
                
                if (existingIndex !== -1) {
                    // 更新现有记录
                    progressData[existingIndex] = progress;
                } else {
                    // 添加新记录
                    progressData.push(progress);
                }
                
                safeStorageSet({ 'videoProgress': progressData });
                console.log('已保存进度:', progress);
            });
        } catch (error) {
            console.error('保存进度时出错:', error);
            createNotification('保存进度失败，请重新加载扩展', false);
        }
    }
}

// 定义一个映射来存储iframe和其中视频的关系
const iframeVideoMap = new Map();

// 处理来自iframe的消息
function setupMessageListener() {
    window.addEventListener('message', (event) => {
        try {
            const message = event.data;
            
            // 确保消息有type字段
            if (!message || !message.type) return;
            
            console.log('接收到iframe消息:', message.type);
            
            // 处理视频信息消息
            if (message.type === 'VIDEO_INFO') {
                // 找到发送消息的iframe
                const iframes = document.querySelectorAll('iframe');
                let sourceIframe = null;
                
                for (const iframe of iframes) {
                    if (iframe.contentWindow === event.source) {
                        sourceIframe = iframe;
                        break;
                    }
                }
                
                if (sourceIframe) {
                    console.log('收到视频信息，来自iframe:', sourceIframe.src);
                    
                    // 存储iframe与视频的关系
                    iframeVideoMap.set(sourceIframe, {
                        info: message.videoInfo,
                        lastUpdatedTime: 0
                    });
                    
                    // 刷新该iframe的边框和按钮
                    addPulseBorder(sourceIframe);
                    createSaveButton(sourceIframe);
                }
            }
            
            // 处理视频进度更新
            if (message.type === 'VIDEO_PROGRESS') {
                // 找到发送消息的iframe
                const iframes = document.querySelectorAll('iframe');
                let sourceIframe = null;
                
                for (const iframe of iframes) {
                    if (iframe.contentWindow === event.source) {
                        sourceIframe = iframe;
                        break;
                    }
                }
                
                if (sourceIframe && iframeVideoMap.has(sourceIframe)) {
                    // 更新视频信息
                    const videoData = iframeVideoMap.get(sourceIframe);
                    videoData.lastUpdatedTime = message.currentTime;
                    videoData.duration = message.duration;
                    
                    // 每30秒自动保存一次进度
                    const now = Date.now();
                    if (!videoData.lastSaveTime || now - videoData.lastSaveTime > 30000) {
                        videoData.lastSaveTime = now;
                        saveIframeVideoProgress(sourceIframe, message.currentTime, message.duration);
                    }
                    
                    iframeVideoMap.set(sourceIframe, videoData);
                }
            }
            
            // 处理视频加载完成消息
            if (message.type === 'VIDEO_LOADED') {
                console.log('视频加载完成，时长:', message.duration);
            }
            
            // 处理时间设置确认
            if (message.type === 'TIME_SET_CONFIRMATION') {
                console.log('视频时间已设置为:', message.time);
                createNotification(`视频已跳转到 ${formatTime(message.time)}`);
            }
            
        } catch (error) {
            console.log('处理iframe消息时出错:', error);
        }
    });
    
    console.log('已设置iframe消息监听器');
}

// 格式化时间（秒转为MM:SS格式）
function formatTime(seconds) {
    if (isNaN(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 保存iframe中视频的进度
function saveIframeVideoProgress(iframe, currentTime, duration) {
    // 检查扩展上下文是否有效
    if (!isExtensionContextValid()) {
        console.log('扩展上下文无效，无法保存iframe进度');
        createNotification('扩展已更新或重新加载，请刷新页面', false);
        return;
    }
    
    if (!iframe || !currentTime) return;
    
    const videoSrc = iframe.src || iframe.id || 'iframe-' + Date.now();
    const progressPercent = (currentTime / duration * 100).toFixed(2) + '%';
    const formattedTime = formatTime(currentTime);
    
    const progress = {
        videoSrc: videoSrc,
        progress: progressPercent,
        currentTime: formattedTime,
        currentTimeInSeconds: currentTime,
        duration: duration,
        timestamp: Date.now(),
        isIframe: true
    };
    
    try {
        safeStorageGet(['videoProgress'], function(result) {
            let progressData = result.videoProgress || [];
            
            // 查找是否已存在该视频的进度记录
            const existingIndex = progressData.findIndex(item => item.videoSrc === videoSrc);
            
            if (existingIndex !== -1) {
                // 更新现有记录
                progressData[existingIndex] = progress;
            } else {
                // 添加新记录
                progressData.push(progress);
            }
            
            safeStorageSet({ 'videoProgress': progressData });
            console.log('已保存iframe视频进度:', progress);
        });
    } catch (error) {
        console.error('保存iframe进度时出错:', error);
        createNotification('保存进度失败，请重新加载扩展', false);
    }
}

// 修改恢复特定视频的进度函数，支持postMessage通信
function restoreSpecificVideoProgress(element) {
    // 检查扩展上下文是否有效
    if (!isExtensionContextValid()) {
        console.log('扩展上下文无效，无法恢复进度');
        createNotification('扩展已更新或重新加载，请刷新页面', false);
        return;
    }
    
    const videoSrc = element.tagName === 'IFRAME' ? 
        (element.src || element.id || 'iframe-' + Date.now()) : 
        (element.src || element.id || 'video-' + Date.now());
    
    try {
        safeStorageGet(['videoProgress'], function(result) {
            if (!result.videoProgress || result.videoProgress.length === 0) {
                createNotification('未找到任何观看记录', false);
                return;
            }
            
            // 查找视频的进度记录
            const progressData = result.videoProgress.find(item => item.videoSrc === videoSrc);
            
            if (!progressData) {
                createNotification('未找到该视频的进度记录', false);
                return;
            }
            
            // 恢复进度
            if (element.tagName === 'VIDEO') {
                // 直接设置视频当前时间
                element.currentTime = progressData.currentTimeInSeconds;
                element.play().catch(error => {
                    console.log('视频播放失败:', error);
                });
                createNotification(`已恢复到 ${progressData.currentTime}`, true);
            } else if (element.tagName === 'IFRAME') {
                // 对于iframe，使用postMessage通信
                try {
                    console.log('尝试使用postMessage恢复iframe视频进度:', progressData.currentTimeInSeconds);
                    
                    // 向iframe发送设置时间的消息
                    element.contentWindow.postMessage({
                        type: 'SET_VIDEO_TIME',
                        time: progressData.currentTimeInSeconds
                    }, '*');
                    
                    // 提示用户
                    createNotification(`正在将视频恢复到 ${progressData.currentTime}`, true);
                    
                    // 聚焦iframe
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } catch (error) {
                    console.log('使用postMessage恢复进度失败:', error);
                    createNotification(`请手动将视频调整到 ${progressData.currentTime}`, true);
                }
            }
        });
    } catch (error) {
        console.error('恢复进度时出错:', error);
        createNotification('恢复进度失败，请重新加载扩展', false);
    }
}

// 恢复视频进度 (用于悬浮球点击事件)
function restoreVideoProgress() {
    if (!isExtensionContextValid()) {
        console.log('扩展上下文无效，无法恢复进度');
        createNotification('扩展已更新或重新加载，请刷新页面', false);
        return;
    }
    
    safeStorageGet(['videoProgress'], function(result) {
        if (result.videoProgress && result.videoProgress.length > 0) {
            let restoredAny = false;
            
            result.videoProgress.forEach(data => {
                // 处理普通视频元素
                const videos = document.querySelectorAll('video');
                videos.forEach(video => {
                    if (video.src === data.videoSrc || video.id === data.videoSrc) {
                        video.currentTime = data.currentTimeInSeconds;
                        video.play().catch(error => {
                            console.log('视频播放失败:', error);
                        });
                        
                        // 滚动到视频位置
                        video.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        restoredAny = true;
                    }
                });
                
                // 处理iframe
                if (data.isIframe) {
                    const iframes = document.querySelectorAll('iframe');
                    iframes.forEach(iframe => {
                        if (iframe.src === data.videoSrc || iframe.id === data.videoSrc) {
                            // 无法直接控制iframe内的视频，但可以滚动到iframe位置
                            iframe.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            restoredAny = true;
                        }
                    });
                }
            });
            
            if (restoredAny) {
                createNotification('已恢复上次观看进度');
            } else {
                createNotification('未找到可恢复的视频记录', false);
            }
        } else {
            createNotification('未找到任何观看记录', false);
        }
    });
}

// 处理单个元素 (视频或iframe)
function processElement(element) {
    console.log('处理元素:', element.tagName, element);
    
    // 添加边框和保存按钮
    addPulseBorder(element);
    createSaveButton(element);
    
    // 如果是视频元素，添加进度监听
    if (element.tagName === 'VIDEO') {
        element.addEventListener('timeupdate', () => {
            saveVideoProgress(element);
        });
        
        // 输出视频信息
        console.log('视频详情:', {
            src: element.src,
            id: element.id,
            class: element.className,
            duration: element.duration,
            currentTime: element.currentTime
        });
    } else if (element.tagName === 'IFRAME') {
        // 输出iframe信息
        console.log('Iframe详情:', {
            src: element.src,
            id: element.id,
            class: element.className,
            width: element.width,
            height: element.height
        });
        
        // 安全地尝试访问iframe内容
        try {
            // 检查是否同源
            const src = element.src || '';
            if (src && new URL(src).origin === window.location.origin) {
                const iframeDoc = element.contentDocument || element.contentWindow.document;
                const iframeVideos = iframeDoc.querySelectorAll('video');
                
                if (iframeVideos.length > 0) {
                    console.log(`在iframe中找到${iframeVideos.length}个视频元素`);
                    iframeVideos.forEach(video => {
                        console.log('iframe内视频详情:', {
                            src: video.src,
                            id: video.id,
                            class: video.className
                        });
                    });
                } else {
                    console.log('iframe中未找到视频元素');
                }
            } else {
                console.log('跨域iframe，标记为视频容器但无法访问内部内容');
                // 为跨域iframe添加标记
                const marker = document.createElement('div');
                marker.className = 'fake-video-marker';
                marker.textContent = '视频内容';
                element.parentElement.appendChild(marker);
            }
        } catch (error) {
            // 安静地处理跨域错误
            console.log('跨域限制，将iframe视为视频容器');
        }
    }
}

// 查找页面中的所有视频元素和iframe
function detectVideoContent() {
    console.log('开始检测视频内容...');
    
    // 获取所有video标签
    const videos = document.querySelectorAll('video');
    console.log('找到video标签数量:', videos.length);
    videos.forEach(processElement);
    
    // 获取所有iframe标签
    const iframes = document.querySelectorAll('iframe');
    console.log('找到iframe标签数量:', iframes.length);
    
    // 处理iframe - 特别关注视频相关的iframe
    iframes.forEach(iframe => {
        // 检查iframe是否与视频相关 (基于src、宽高比等)
        const src = iframe.src ? iframe.src.toLowerCase() : '';
        const width = parseInt(iframe.width) || iframe.clientWidth;
        const height = parseInt(iframe.height) || iframe.clientHeight;
        const aspectRatio = width / height;
        
        // 视频iframe通常有特定的宽高比 (约16:9或4:3)
        const isVideoAspectRatio = (aspectRatio > 1.3 && aspectRatio < 2.0);
        
        // 检查src是否包含视频相关关键词
        const hasVideoKeywords = src.includes('video') || 
                               src.includes('player') || 
                               src.includes('embed') || 
                               src.includes('media') ||
                               src.includes('myqcloud');  // 基于您提供的示例
        
        if (isVideoAspectRatio || hasVideoKeywords) {
            console.log('发现可能的视频iframe:', iframe.src);
            processElement(iframe);
        }
    });
    
    // 如果没有找到任何视频内容，提示用户
    if (videos.length === 0 && iframes.length === 0) {
        console.log('未找到任何视频内容');
        createNotification('未找到任何视频内容', false);
    }
    
    // 创建观察器监听新添加的视频和iframe
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(node => {
                    // 检查新添加的视频和iframe
                    if (node.nodeName === 'VIDEO') {
                        console.log('检测到新视频元素:', node);
                        processElement(node);
                        createNotification('检测到新的视频内容');
                    } else if (node.nodeName === 'IFRAME') {
                        // 检查iframe是否与视频相关
                        const src = node.src ? node.src.toLowerCase() : '';
                        if (src.includes('video') || src.includes('player') || src.includes('embed') || src.includes('myqcloud')) {
                            console.log('检测到新的视频iframe:', node);
                            processElement(node);
                            createNotification('检测到新的视频内容');
                        }
                    }
                    
                    // 检查添加的节点是否包含视频或iframe
                    if (node.querySelectorAll) {
                        const childVideos = node.querySelectorAll('video');
                        const childIframes = node.querySelectorAll('iframe');
                        
                        if (childVideos.length > 0) {
                            childVideos.forEach(video => {
                                console.log('在新节点中检测到视频:', video);
                                processElement(video);
                            });
                            createNotification(`检测到${childVideos.length}个新视频`);
                        }
                        
                        if (childIframes.length > 0) {
                            childIframes.forEach(iframe => {
                                // 检查iframe是否与视频相关
                                const src = iframe.src ? iframe.src.toLowerCase() : '';
                                if (src.includes('video') || src.includes('player') || src.includes('embed') || src.includes('myqcloud')) {
                                    console.log('在新节点中检测到视频iframe:', iframe);
                                    processElement(iframe);
                                }
                            });
                        }
                    }
                });
            }
        });
    });
    
    // 观察整个文档变化
    observer.observe(document.body, { 
        childList: true, 
        subtree: true 
    });
}

// 检查扩展权限
function checkExtensionPermissions() {
    console.log('检查扩展权限...');
    
    // 输出当前页面信息
    console.log('当前页面URL:', window.location.href);
    console.log('当前页面域名:', window.location.hostname);
    console.log('当前页面协议:', window.location.protocol);
    
    // 尝试访问document确认内容脚本注入成功
    if (document && document.body) {
        console.log('内容脚本成功注入到页面');
    } else {
        console.error('内容脚本注入失败');
    }
    
    // 检查是否有iframe
    const iframes = document.querySelectorAll('iframe');
    console.log(`页面中有${iframes.length}个iframe`);
    
    iframes.forEach((iframe, index) => {
        try {
            // 安全地尝试获取iframe的源信息
            const src = iframe.src || '';
            const origin = src ? (new URL(src).origin) : 'unknown';
            const sameOrigin = origin === window.location.origin;
            
            console.log(`Iframe #${index + 1}:`, {
                src: src,
                origin: origin,
                sameOrigin: sameOrigin,
                width: iframe.width,
                height: iframe.height
            });
            
            // 只尝试访问同源iframe
            if (sameOrigin) {
                try {
                    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                    console.log(`Iframe #${index + 1} 可以访问内容`);
                } catch (error) {
                    console.log(`Iframe #${index + 1} 无法访问内容:`, error.message);
                }
            } else {
                console.log(`Iframe #${index + 1} 是跨域iframe，无法直接访问内容`);
            }
        } catch (error) {
            console.log(`处理Iframe #${index + 1}时出错:`, error.message);
        }
    });
}

// 显示插件信息
function showPluginInfo() {
    // 如果已经存在信息框，则先移除
    const existingInfo = document.getElementById('plugin-info-box');
    if (existingInfo && existingInfo.parentNode) {
        existingInfo.parentNode.removeChild(existingInfo);
        return;
    }
    
    // 创建插件信息框
    const infoBox = document.createElement('div');
    infoBox.id = 'plugin-info-box';
    
    // 设置插件信息内容
    infoBox.innerHTML = `
        <div class="plugin-info-header">
            <h2>ASU Canvas视频进度保存插件</h2>
            <span class="plugin-info-close">×</span>
        </div>
        <div class="plugin-info-content">
            <p><strong>作者：</strong>ASU MENG - Junqi Wang</p>
            <p><strong>版本：</strong>V1.0</p>
            <p><strong>开发目的：</strong>自己使用Canvas学习，每次都要记录视频时间，十分不方便，于是开发这个插件来帮助大家，也是帮助自己偷懒，(*╹▽╹*)</p>
        </div>
    `;
    
    // 添加到页面
    document.body.appendChild(infoBox);
    
    // 添加关闭按钮点击事件
    const closeBtn = infoBox.querySelector('.plugin-info-close');
    closeBtn.addEventListener('click', () => {
        if (infoBox.parentNode) {
            infoBox.parentNode.removeChild(infoBox);
        }
    });
    
    // 点击其他区域关闭
    document.addEventListener('click', function closeInfoBox(e) {
        if (!infoBox.contains(e.target) && e.target.id !== 'video-progress-ball') {
            if (infoBox.parentNode) {
                infoBox.parentNode.removeChild(infoBox);
                document.removeEventListener('click', closeInfoBox);
            }
        }
    });
}

// 初始化
function init() {
    console.log('Canvas视频进度记录器初始化...');
    
    // 检查扩展上下文是否有效
    if (!isExtensionContextValid()) {
        console.error('扩展上下文无效，某些功能可能无法正常工作');
        createNotification('扩展上下文无效，请刷新页面或重新加载扩展', false);
    }
    
    // 检查扩展权限
    checkExtensionPermissions();
    
    // 设置消息监听器
    setupMessageListener();
    
    // 创建悬浮球
    const ball = createFloatingBall();
    ball.addEventListener('click', showPluginInfo);
    
    // 等待一段时间再检测视频内容，确保页面完全加载
    setTimeout(() => {
        detectVideoContent();
    }, 2000);
    
    console.log('初始化完成，等待用户交互...');
}

// 当页面加载完成后初始化
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
} else {
    window.addEventListener('load', init);
} 