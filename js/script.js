// script.js - 修正版本
(function() {
    // 检查所有必需的类是否已定义
    function checkDependencies() {
        const requiredClasses = [
            'VerificationSystem',
            'HCaptchaIntegration',
            'FallbackCaptchaSystem'
        ];
        
        for (const className of requiredClasses) {
            if (typeof window[className] === 'undefined') {
                console.error(`必需的类 ${className} 未定义`);
                return false;
            }
        }
        return true;
    }
    
    // 等待依赖加载
    function waitForDependencies(callback, maxAttempts = 10, interval = 100) {
        let attempts = 0;
        
        function check() {
            attempts++;
            
            if (checkDependencies()) {
                callback();
                return true;
            }
            
            if (attempts >= maxAttempts) {
                console.error('等待依赖超时，无法初始化验证系统');
                return false;
            }
            
            setTimeout(check, interval);
            return false;
        }
        
        check();
    }
    
    // 初始化验证系统
    function initVerificationSystem() {
        try {
            // 检查 DOM 元素
            const requiredElements = [
                'accessKey',
                'verifyBtn',
                'hcaptchaContainer',
                'fallbackCaptchaContainer'
            ];
            
            let allElementsExist = true;
            requiredElements.forEach(id => {
                if (!document.getElementById(id)) {
                    console.warn(`元素 ${id} 未找到`);
                    allElementsExist = false;
                }
            });
            
            if (allElementsExist) {
                // 创建验证系统实例
                window.verificationSystem = new HCaptchaIntegration();
                
                // 确保 hCaptcha 回调函数在全局可访问
                window.onCaptchaVerified = function(token) {
                    if (window.verificationSystem && window.verificationSystem.onCaptchaVerified) {
                        window.verificationSystem.onCaptchaVerified(token);
                    }
                };
                
                window.onCaptchaExpired = function() {
                    if (window.verificationSystem && window.verificationSystem.onCaptchaExpired) {
                        window.verificationSystem.onCaptchaExpired();
                    }
                };
                
                window.onCaptchaError = function() {
                    if (window.verificationSystem && window.verificationSystem.onCaptchaError) {
                        window.verificationSystem.onCaptchaError();
                    }
                };
                
                console.log('验证系统初始化成功');
            } else {
                console.error('必需的 DOM 元素缺失，无法初始化验证系统');
            }
        } catch (error) {
            console.error('初始化验证系统时出错:', error);
        }
    }
    
    // 页面加载后开始初始化
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM 加载完成，开始检查依赖...');
        waitForDependencies(initVerificationSystem);
    });
    
    // 如果 hCaptcha 没有加载，5秒后自动切换到备用模式
    setTimeout(() => {
        if (window.verificationSystem && !window.hcaptcha) {
            console.warn('hCaptcha 未加载，自动切换到备用模式');
            window.verificationSystem.switchToFallbackMode();
        }
    }, 5000);
})();