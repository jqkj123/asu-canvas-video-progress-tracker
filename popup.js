document.addEventListener('DOMContentLoaded', function() {
    const progressList = document.getElementById('progress-list');

    function formatProgress(progressValue) {
        if (typeof progressValue === 'string' && progressValue.trim().endsWith('%')) {
            const percentage = parseFloat(progressValue);
            return Number.isNaN(percentage) ? '0.0%' : `${percentage.toFixed(1)}%`;
        }

        const progress = parseFloat(progressValue);
        if (Number.isNaN(progress)) {
            return '0.0%';
        }

        return `${(progress * 100).toFixed(1)}%`;
    }
    
    chrome.storage.local.get(['videoProgress'], function(result) {
        if (result.videoProgress && result.videoProgress.length > 0) {
            result.videoProgress.forEach(data => {
                const progressItem = document.createElement('div');
                progressItem.className = 'progress-item';
                
                const progress = formatProgress(data.progress);
                const time = new Date(data.timestamp).toLocaleString();
                
                progressItem.innerHTML = `
                    <div>进度: ${progress}</div>
                    <div>当前时间: ${data.currentTime}</div>
                    <div class="progress-time">记录时间: ${time}</div>
                `;
                
                progressList.appendChild(progressItem);
            });
        } else {
            progressList.innerHTML = '<p>暂无视频播放记录</p>';
        }
    });
}); 
