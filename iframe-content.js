// iframe-content.js - 在视频iframe内部运行的脚本

console.log('Canvas视频进度跟踪器: iframe内容脚本已加载');

// 查找iframe内的视频元素
function findVideoElements() {
    const videos = document.querySelectorAll('video');
    console.log(`iframe中找到${videos.length}个视频元素`);
    
    if (videos.length > 0) {
        // 为第一个视频元素添加控制功能
        setupVideoControl(videos[0]);
    }
}

// 监听来自父页面的消息
window.addEventListener('message', (event) => {
    try {
        const message = event.data;
        
        // 处理设置视频时间的消息
        if (message.type === 'SET_VIDEO_TIME') {
            console.log(`设置视频时间: ${message.time}秒`);
            
            const videoElement = findMainVideoElement();
            if (videoElement && !isNaN(message.time)) {
                // 保存当前的播放状态
                const wasPlaying = !videoElement.paused;
                
                // 设置时间
                videoElement.currentTime = message.time;
                
                // 如果视频之前是播放状态，则继续播放
                if (wasPlaying) {
                    videoElement.play().catch(err => {
                        console.log('自动播放失败:', err);
                    });
                }
                
                // 发送确认消息
                window.parent.postMessage({
                    type: 'TIME_SET_CONFIRMATION',
                    time: videoElement.currentTime
                }, '*');
            }
        }
        
        // 处理播放/暂停消息
        if (message.type === 'VIDEO_PLAY_PAUSE') {
            const videoElement = findMainVideoElement();
            if (videoElement) {
                if (videoElement.paused) {
                    videoElement.play().catch(err => {
                        console.log('播放失败:', err);
                    });
                } else {
                    videoElement.pause();
                }
                
                // 发送当前状态
                window.parent.postMessage({
                    type: 'VIDEO_STATUS',
                    paused: videoElement.paused
                }, '*');
            }
        }
        
        // 处理获取当前时间的请求
        if (message.type === 'GET_CURRENT_TIME') {
            console.log('收到获取当前时间请求');
            
            const videoElement = findMainVideoElement();
            if (videoElement) {
                // 发送当前时间和时长给父页面
                window.parent.postMessage({
                    type: 'CURRENT_TIME_RESPONSE',
                    requestId: message.requestId,
                    currentTime: videoElement.currentTime,
                    duration: videoElement.duration
                }, '*');
                
                console.log('已发送时间信息:', {
                    currentTime: videoElement.currentTime,
                    duration: videoElement.duration
                });
            } else {
                // 找不到视频元素，发送错误响应
                window.parent.postMessage({
                    type: 'CURRENT_TIME_RESPONSE',
                    requestId: message.requestId,
                    error: 'VIDEO_NOT_FOUND'
                }, '*');
                
                console.log('找不到视频元素');
            }
        }
    } catch (error) {
        console.log('处理消息时出错:', error);
    }
});

// 查找页面中的主视频元素
function findMainVideoElement() {
    const videos = document.querySelectorAll('video');
    
    if (videos.length === 0) {
        return null;
    }
    
    // 如果只有一个视频，直接返回
    if (videos.length === 1) {
        return videos[0];
    }
    
    // 如果有多个视频，返回正在播放的或者最大的那个
    let mainVideo = null;
    let maxArea = 0;
    
    for (const video of videos) {
        // 优先返回正在播放的视频
        if (!video.paused) {
            return video;
        }
        
        // 计算视频区域
        const area = video.offsetWidth * video.offsetHeight;
        if (area > maxArea) {
            maxArea = area;
            mainVideo = video;
        }
    }
    
    return mainVideo;
}

// 为视频元素设置控制功能
function setupVideoControl(videoElement) {
    console.log('设置视频控制:', videoElement);
    
    // 存储视频信息
    const videoInfo = {
        src: videoElement.src,
        id: videoElement.id,
        duration: videoElement.duration
    };
    
    // 向父页面发送视频信息
    window.parent.postMessage({
        type: 'VIDEO_INFO',
        videoInfo: videoInfo
    }, '*');
    
    // 监听视频事件
    videoElement.addEventListener('loadedmetadata', () => {
        window.parent.postMessage({
            type: 'VIDEO_LOADED',
            duration: videoElement.duration
        }, '*');
    });
    
    videoElement.addEventListener('timeupdate', () => {
        // 每秒发送一次进度更新，避免过多通信
        const now = Date.now();
        if (!lastProgressUpdate || now - lastProgressUpdate > 1000) {
            lastProgressUpdate = now;
            
            window.parent.postMessage({
                type: 'VIDEO_PROGRESS',
                currentTime: videoElement.currentTime,
                duration: videoElement.duration
            }, '*');
        }
    });
    
    console.log('视频控制设置完成');
}

// 跟踪上次进度更新时间
let lastProgressUpdate = 0;

// 等待页面加载完成
if (document.readyState === 'complete') {
    findVideoElements();
} else {
    window.addEventListener('load', findVideoElements);
}

// 如果初始检测没有找到视频，可能是动态加载的，设置观察器
const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        if (mutation.type === 'childList') {
            const videos = document.querySelectorAll('video');
            if (videos.length > 0) {
                console.log('通过观察器检测到视频元素');
                observer.disconnect();
                setupVideoControl(videos[0]);
                break;
            }
        }
    }
});

// 开始观察DOM变化
observer.observe(document.body, {
    childList: true,
    subtree: true
}); 