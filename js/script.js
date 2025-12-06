/**
 * 主入口文件
 * 初始化整个验证系统
 */

// 页面加载后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 创建验证系统实例
    window.verificationSystem = new HCaptchaIntegration();
    
    // 使 hCaptcha 回调函数在全局可访问
    window.onCaptchaVerified = (token) => {
        window.verificationSystem.onCaptchaVerified(token);
    };
    
    window.onCaptchaExpired = () => {
        window.verificationSystem.onCaptchaExpired();
    };
    
    window.onCaptchaError = () => {
        window.verificationSystem.onCaptchaError();
    };
    
    // 如果 hCaptcha 没有加载，自动切换到备用模式
    setTimeout(() => {
        if (!window.hcaptcha) {
            console.warn('hCaptcha 未加载，自动切换到备用模式');
            window.verificationSystem.switchToFallbackMode();
        }
    }, 5000);
    
    // 更新最后更新时间
    const lastUpdate = document.getElementById('lastUpdate');
    if (lastUpdate) {
        lastUpdate.textContent = new Date().toISOString().split('T')[0];
    }
});