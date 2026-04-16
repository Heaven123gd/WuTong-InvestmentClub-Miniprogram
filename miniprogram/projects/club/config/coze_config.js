/**
 * Coze API 配置文件
 * 用于集中管理Coze API的相关配置信息
 *
 * 配置说明：
 * 1. apiKey: 在 Coze 控制台获取的 Personal Access Token
 *    获取路径：Coze控制台 -> 个人设置 -> API Keys -> 创建新的Token
 *
 * 2. workflowId: 您创建的 Workflow 的唯一标识
 *    获取路径：Coze控制台 -> Workflows -> 选择您的Workflow -> 复制ID
 *
 * 3. botId: 如果使用Bot模式而非Workflow模式，需要配置Bot ID
 *    获取路径：Coze控制台 -> Bots -> 选择您的Bot -> 复制ID
 *
 * 注意事项：
 * - 请确保在微信小程序后台配置了合法域名：https://api.coze.cn
 * - API Key 是敏感信息，生产环境建议使用云函数代理，避免暴露在前端
 * - Workflow 和 Bot 是两种不同的调用模式，请根据实际情况选择
 *
 * Ver: 1.0.0
 * Date: 2025-11-12
 */

const CozeConfig = {
	// ==================== 基础配置 ====================

	// Coze API Key（Personal Access Token）
	// 重要：生产环境请使用云函数代理，不要直接暴露在前端
	apiKey: 'pat_wQ6E6cCCg749TTndTM4iYyz2ztoicHiNcQnkm0HiW9eGzHBwTDcfV1OM3yMzePMc',

	// Workflow ID（当前使用的模式）
	workflowId: '7571832952179949620',

	// Bot ID（备用，如果使用Bot模式）
	botId: '7572024338069815350',

	// ==================== API 端点配置 ====================

	// API 基础URL
	baseUrl: 'https://api.coze.cn',

	// Workflow 运行接口（当前使用）
	workflowRunUrl: 'https://api.coze.cn/v1/workflow/run',

	// Bot 会话创建
	conversation_create_Url: 'https://api.coze.cn/v1/conversation/create',

	// Bot 消息创建
	message_create_Url: 'https://api.coze.cn/v3/chat',

	// Bot 消息巡检
	message_retrieve_Url: 'https://api.coze.cn/v3/chat/retrieve',

	//Bot 消息获取
	message_list_Url: 'https://api.coze.cn/v3/chat/message/list',
	// ==================== 请求配置 ====================

	// 请求超时时间（毫秒）
	// 建议：30秒，根据实际AI响应速度调整
	timeout: 30000,

	// 是否启用流式响应
	// 注意：由于微信小程序的限制，已改用非流式轮询方案
	stream: false,

	// 是否启用调试日志
	// 生产环境建议设置为 false
	debug: true,

	// ==================== 默认参数 ====================

	// 默认请求参数
	defaultParams: {
		stream:true
	},

	// ==================== 响应格式说明 ====================

	/**
	 * Coze Workflow API 响应格式（参考）：
	 *
	 * 成功响应：
	 * {
	 *   "code": 0,
	 *   "msg": "success",
	 *   "data": "这是AI的回答内容"  // 或者是对象 { "output": "回答内容" }
	 * }
	 *
	 * 错误响应：
	 * {
	 *   "code": 4000,
	 *   "msg": "错误信息"
	 * }
	 *
	 * 注意：实际响应格式可能因Workflow配置不同而有所差异
	 * 请根据实际返回的数据结构调整解析逻辑
	 */
};

module.exports = CozeConfig;

