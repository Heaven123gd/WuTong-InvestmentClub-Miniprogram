const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');
const pageHelper = require('../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');
const CozeConfig = require('../../../config/coze_config.js');

// 调试日志辅助函数
const debugLog = (...args) => {
	if (CozeConfig.debug) {
		console.log(...args);
	}
};

Page({
	/**
	 * 页面的初始数据
	 */
	data: {
		isLogin: false,

		// 用户信息
		userInfo: null,
		userAvatar: '/images/tabbar/my.png', // 默认头像

		// 当前会话信息
		conversationId: '', // 本地会话ID
		cozeConversationId: '', // Coze API返回的conversation_id
		conversationTitle: '新对话',

		// 输入框
		question: '',

		// 对话历史
		messages: [],

		// 加载状态
		isLoading: false,
		isCreatingConversation: false,

		// 历史对话侧边栏
		showHistorySidebar: false, // 是否显示侧边栏
		conversationList: [], // 会话列表

		// SSE流式传输相关
		lastArrayBuffer: {} // 存储不完整的UTF-8字节数据
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		ProjectBiz.initPage(this);

		// 强制登录检查：必须登录才能使用 AI 问答功能
		if (!await PassportBiz.loginMustBackWin(this)) return;

		// 获取用户头像
		this._getUserAvatar();

		// 检查是否从历史记录页面跳转过来（带conversationId参数）
		if (options.conversationId) {
			this.setData({
				conversationId: options.conversationId
			});
		}
	},

	/**
	 * 获取用户头像
	 * 优先从 PassportBiz 的 token 中获取，这是项目标准的用户信息存储方式
	 */
	_getUserAvatar: function () {
		try {
			// 方法 1：从 PassportBiz token 中获取（推荐）
			const token = PassportBiz.getToken();
			if (token && token.pic) {
				console.log('✅ 从 token 获取用户头像:', token.pic);
				this.setData({
					userInfo: {
						name: token.name || '用户',
						pic: token.pic
					},
					userAvatar: token.pic
				});
				return;
			}

			// 方法 2：从微信存储中获取（兼容旧版本）
			const userInfo = wx.getStorageSync('userInfo');
			if (userInfo && userInfo.avatarUrl) {
				console.log('✅ 从 Storage 获取用户头像:', userInfo.avatarUrl);
				this.setData({
					userInfo: userInfo,
					userAvatar: userInfo.avatarUrl
				});
				return;
			}

			// 方法 3：使用默认头像
			console.log('ℹ️ 未找到用户头像，使用默认头像');
		} catch (err) {
			console.error('❌ 获取用户头像失败:', err);
		}
	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow: function () {
		// 检查登录状态
		if (!PassportBiz.isLogin()) {
			this.setData({
				isLogin: false
			});
			return;
		}

		this.setData({
			isLogin: true
		});

		// 🚀 优化：每次显示页面时刷新用户头像（确保获取最新头像）
		this._getUserAvatar();

		// 如果有conversationId，加载历史消息
		if (this.data.conversationId) {
			this._loadConversationMessages();
		} else {
			// 否则自动创建新会话
			this._createNewConversation();
		}
	},

	/**
	 * 页面跳转
	 */
	url: function (e) {
		pageHelper.url(e, this);
	},

	/**
	 * 输入框内容变化
	 */
	bindQuestionInput: function (e) {
		this.setData({
			question: e.detail.value
		});
	},

	/**
	 * 发送问题
	 * 优化策略：
	 * 1. 立即显示用户消息和加载状态（不等待数据库）
	 * 2. 并行执行：保存用户消息到数据库 + 调用 Coze API
	 * 3. 数据库保存失败不影响用户看到 AI 回复
	 */
	bindSendTap: async function () {
		// 检查登录状态
		if (!PassportBiz.isLogin()) {
			PassportBiz.loginMust();
			return;
		}

		let question = this.data.question.trim();

		if (!question) {
			pageHelper.showModal('请输入问题');
			return;
		}

		if (question.length > 2000) {
			pageHelper.showModal('问题长度不能超过2000字');
			return;
		}

		// 确保有会话ID
		if (!this.data.conversationId || !this.data.cozeConversationId) {
			pageHelper.showModal('会话未初始化，请稍后重试');
			return;
		}

		// 🚀 优化点 1：立即添加用户消息到界面（不等待数据库）
		this._addMessage('user', question);

		// 🚀 优化点 2：立即清空输入框并显示加载状态
		this.setData({
			question: '',
			isLoading: true
		});

		try {
			// 🚀 优化点 3：并行执行数据库保存和 API 调用
			// 不使用 await，让数据库保存在后台异步执行
			this._saveUserMessageAsync(question);

			// 🚀 优化点 4：立即调用 Coze API（不等待数据库保存完成）
			let startTime = Date.now();
			await this._sendMessageToCoze(question);
			let responseTime = Date.now() - startTime;

			console.log('✅ AI回答成功，响应时间:', responseTime + 'ms');

			// 注意：_sendMessageToCoze 内部已经更新了占位消息，这里不需要再添加
			// 如果添加会导致消息重复显示

		} catch (err) {
			console.error('❌ AI问答失败，详细错误:', err);

			// 显示详细错误信息
			let errorMsg = '抱歉，AI服务暂时不可用';
			if (err.message) {
				if (err.message.includes('配置不完整')) {
					errorMsg = '系统配置错误，请联系管理员';
				} else if (err.message.includes('超时')) {
					errorMsg = '请求超时，请检查网络后重试';
				} else if (err.message.includes('网络')) {
					errorMsg = '网络连接失败，请检查网络设置';
				} else {
					errorMsg = `错误：${err.message}`;
				}
			}

			this._addMessage('assistant', errorMsg);

			// 🚀 优化点 5：即使 API 失败，也尝试保存用户消息（避免数据丢失）
			// 已经在上面异步保存了，这里不需要额外处理

		} finally {
			this.setData({
				isLoading: false
			});
		}
	},

	/**
	 * 点击推荐问题
	 */
	onSuggestedQuestionTap: function (e) {
		console.log('💡 用户点击推荐问题');

		// 检查登录状态
		if (!PassportBiz.isLogin()) {
			PassportBiz.loginMust();
			return;
		}

		// 检查是否正在加载
		if (this.data.isLoading) {
			wx.showToast({
				title: '请等待当前回复完成',
				icon: 'none',
				duration: 2000
			});
			return;
		}

		// 获取推荐问题文本
		const question = e.currentTarget.dataset.question;
		console.log('📝 推荐问题内容:', question);

		if (!question) {
			console.error('❌ 推荐问题为空');
			return;
		}

		// 清空所有消息中的推荐问题（只保留最新的）
		let messages = this.data.messages;
		messages.forEach(msg => {
			if (msg.suggestedQuestions) {
				delete msg.suggestedQuestions;
			}
		});

		// 设置问题到输入框并自动发送
		this.setData({
			question: question,
			messages: messages
		});

		// 延迟一小段时间后自动触发发送（让用户看到问题被填入）
		setTimeout(() => {
			this.bindSendTap();
		}, 100);
	},

	/**
	 * 创建新会话
	 */
	_createNewConversation: async function () {
		if (this.data.isCreatingConversation) {
			return;
		}

		this.setData({
			isCreatingConversation: true
		});

		try {
			console.log('开始创建新会话...');

			// 1. 调用Coze API创建会话
			let cozeConversationId = await this._createCozeConversation();
			console.log('Coze会话创建成功，ID:', cozeConversationId);

			// 2. 保存会话到数据库
			let result = await this._saveConversationToDb(cozeConversationId);
			console.log('会话保存到数据库成功:', result);

			// 3. 更新页面状态
			this.setData({
				conversationId: result.conversationId,
				cozeConversationId: cozeConversationId,
				conversationTitle: '新对话',
				messages: []
			});

			// 4. 显示欢迎消息
			this._addMessage('assistant', '您好！我是梧桐投资AI智能助手，有什么可以帮助您的吗？');

		} catch (err) {
			console.error('创建会话失败:', err);
			pageHelper.showModal('创建会话失败，请重试');
		} finally {
			this.setData({
				isCreatingConversation: false
			});
		}
	},

	/**
	 * 调用Coze API创建会话
	 */
	_createCozeConversation: async function () {
		console.log('调用Coze API创建会话...');

		let { apiKey, botId, conversation_create_Url, timeout } = CozeConfig;

		if (!apiKey || !botId || !conversation_create_Url) {
			throw new Error('Coze API配置不完整，请检查config/coze_config.js');
		}

		return new Promise((resolve, reject) => {
			let timeoutTimer = setTimeout(() => {
				reject(new Error('创建会话超时'));
			}, timeout);

			wx.request({
				url: conversation_create_Url,
				method: 'POST',
				timeout: timeout,
				header: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${apiKey}`
				},
				data: {
					bot_id: botId
				},
				success: (res) => {
					clearTimeout(timeoutTimer);
					console.log('创建会话API响应:', res);

					if (res.statusCode !== 200) {
						reject(new Error(`创建会话失败 (${res.statusCode})`));
						return;
					}

					if (res.data && res.data.code === 0 && res.data.data && res.data.data.id) {
						resolve(res.data.data.id);
					} else {
						console.error('创建会话响应格式错误:', res.data);
						reject(new Error('创建会话失败：响应格式错误'));
					}
				},
				fail: (err) => {
					clearTimeout(timeoutTimer);
					console.error('创建会话请求失败:', err);
					reject(new Error('网络请求失败'));
				}
			});
		});
	},

	/**
	 * 保存会话到数据库
	 */
	_saveConversationToDb: async function (cozeConversationId) {
		let params = {
			cozeConversationId: cozeConversationId,
			title: '新对话'
		};

		let opts = {
			title: '保存中'
		};

		let result = await cloudHelper.callCloudSumbit('ai_conversation/create', params, opts);
		return result.data;
	},

	/**
	 * 加载会话的历史消息
	 */
	_loadConversationMessages: async function () {
		console.log('📋 开始加载会话消息，conversationId:', this.data.conversationId);

		try {
			// 1. 获取会话详情
			let conversation = await cloudHelper.callCloudData('ai_conversation/detail', {
				conversationId: this.data.conversationId
			});

			console.log('✅ 会话详情加载成功:', conversation);

			if (!conversation) {
				throw new Error('会话不存在');
			}

			// 2. 获取消息列表
			let messagesResult = await cloudHelper.callCloudData('ai_conversation/get_messages', {
				conversationId: this.data.conversationId,
				page: 1,
				size: 100
			});

			console.log('✅ 消息列表加载成功，共', messagesResult.list ? messagesResult.list.length : 0, '条消息');

			// 3. 更新页面数据
			this.setData({
				cozeConversationId: conversation.CONVERSATION_COZE_ID,
				conversationTitle: conversation.CONVERSATION_TITLE,
				messages: []
			});

			// 4. 添加历史消息到界面
			if (messagesResult.list && messagesResult.list.length > 0) {
				for (let msg of messagesResult.list) {
					this._addMessage(msg.MESSAGE_ROLE, msg.MESSAGE_CONTENT, false);
				}
			}

			console.log('✅ 会话消息加载完成');

		} catch (err) {
			console.error('❌ 加载历史消息失败:', err);
			throw err; // 重新抛出错误，让调用者处理
		}
	},

	/**
	 * 发送消息到Coze API（非流式轮询版本）
	 * 实现步骤：
	 * 1. 创建对话并发送消息（POST /v3/chat）
	 * 2. 轮询检查对话状态（GET /v3/chat/retrieve）
	 * 3. 获取完整消息列表（GET /v3/chat/message/list）
	 */
	_sendMessageToCoze: async function (question) {
		console.log('🚀 发送消息到Coze API（非流式轮询模式），问题:', question);

		let { apiKey, botId, message_create_Url, message_retrieve_Url, message_list_Url, timeout } = CozeConfig;
		if (!apiKey || !botId || !message_create_Url || !message_retrieve_Url || !message_list_Url) {
			throw new Error('Coze API配置不完整');
		}

		if (!this.data.cozeConversationId) {
			throw new Error('会话ID不存在');
		}

		console.log("📍 API端点:", message_create_Url);
		console.log("💬 会话ID:", this.data.cozeConversationId);
		console.log("🤖 Bot ID:", botId);

		try {
			// 步骤 1: 创建对话并发送消息
			const chatId = await this._createChat(question);
			console.log('✅ 对话创建成功，chat_id:', chatId);

			// 步骤 2: 轮询检查对话状态
			await this._pollChatStatus(chatId);
			console.log('✅ 对话已完成');

			// 步骤 3: 获取完整消息列表
			const answer = await this._getMessageList(chatId);
			console.log('✅ 获取到AI回复:', answer);

			return answer;
		} catch (error) {
			console.error('❌ 发送消息失败:', error);

			// 如果有占位消息，更新为错误提示
			if (this.data.currentMessageIndex !== undefined && this.data.currentMessageIndex >= 0) {
				const errorMsg = error.message || '抱歉，AI 服务暂时不可用';
				this._updateMessage(this.data.currentMessageIndex, errorMsg, false);
			}

			throw error;
		}
	},

	/**
	 * 步骤 1: 创建对话并发送消息
	 * @param {string} question - 用户问题
	 * @returns {Promise<string>} chat_id
	 */
	_createChat: function (question) {
		return new Promise((resolve, reject) => {
			const { apiKey, botId, message_create_Url, timeout } = CozeConfig;

			// 在消息列表中添加一个占位消息
			const messageIndex = this._addMessage('assistant', '小助手正在思考中，请稍等～', true);

			const requestData = {
				bot_id: botId,
				user_id: '123456',
				additional_messages: [
					{
						role: 'user',
						content: question,
						content_type: 'text'
					}
				],
				stream: false, // 🔥 关键：设置为 false，使用非流式模式
				auto_save_history: true
			};
			console.log('\n========== 步骤 1: 创建对话 ==========');
			console.log('📍 请求地址:', message_create_Url);
			console.log('� Conversation ID:', this.data.cozeConversationId);
			console.log('�📦 请求数据:', JSON.stringify(requestData, null, 2));

			const Url = `${message_create_Url}?conversation_id=${this.data.cozeConversationId}`;
			wx.request({
				url: Url,
				method: 'POST',
				timeout: timeout,
				header: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${apiKey}`,
				},
				data: requestData,
				success: (res) => {
					console.log('✅ 创建对话成功');
					console.log('📊 状态码:', res.statusCode);
					console.log('📦 响应数据:', JSON.stringify(res.data, null, 2));

					if (res.statusCode !== 200) {
						this._updateMessage(messageIndex, '抱歉，AI 回复失败', false);
						reject(new Error(`创建对话失败 (${res.statusCode})`));
						return;
					}

					// 提取 chat_id 和 conversation_id
					const chatId = res.data.data.id;
					const conversationId = res.data.conversation_id;

					console.log('💬 chat_id:', chatId);
					if (!chatId) {
						this._updateMessage(messageIndex, '抱歉，AI 回复失败', false);
						reject(new Error('响应中缺少 chat_id'));
						return;
					}

					// 保存 conversation_id（如果是新会话）
					if (conversationId && !this.data.cozeConversationId) {
						this.setData({
							cozeConversationId: conversationId
						});
						console.log('💾 保存 Coze 会话ID:', conversationId);
					}

					// 保存 messageIndex 供后续使用
					this.setData({
						currentMessageIndex: messageIndex
					});

					resolve(chatId);
				},
				fail: (err) => {
					console.error('❌ 创建对话失败:', err);
					this._updateMessage(messageIndex, '抱歉，网络请求失败', false);
					reject(new Error('网络请求失败: ' + err.errMsg));
				}
			});
		});
	},

	/**
	 * 步骤 2: 轮询检查对话状态
	 * 优化：使用指数退避策略，前几次快速轮询，后续逐渐增加间隔
	 * @param {string} chatId - 对话ID
	 * @returns {Promise<void>}
	 */
	_pollChatStatus: function (chatId) {
		return new Promise((resolve, reject) => {
			const { apiKey, message_retrieve_Url, timeout } = CozeConfig;

			const maxPolls = 30; // 最大轮询次数
			let pollCount = 0;

			console.log('\n========== 步骤 2: 轮询对话状态 ==========');
			console.log('📍 轮询地址:', message_retrieve_Url);
			console.log('🆔 Chat ID:', chatId);
			console.log('🔢 最大轮询次数:', maxPolls);

			// 🚀 优化：计算动态轮询间隔（指数退避）
			const getPollInterval = (count) => {
				if (count <= 3) return 500;   // 前3次：500ms（快速响应）
				if (count <= 10) return 1000;  // 4-10次：1秒
				return 2000;                   // 10次后：2秒（节省资源）
			};

			const poll = () => {
				pollCount++;
				const currentInterval = getPollInterval(pollCount);
				console.log(`\n🔄 第 ${pollCount} 次轮询（间隔: ${currentInterval}ms）...`);

				// 构造完整的 URL（使用 RESTful 路径参数）
				// 格式：/v3/chat/retrieve?conversation_id=xxx&chat_id=xxx
				const pollUrl = `https://api.coze.cn/v3/chat/retrieve?conversation_id=${this.data.cozeConversationId}&chat_id=${chatId}`;
				console.log('📍 完整轮询URL:', pollUrl);

				wx.request({
					url: pollUrl,
					method: 'GET',
					timeout: timeout,
					header: {
						'Content-Type': 'application/json',
						'Authorization': `Bearer ${apiKey}`,
					},
					success: (res) => {
						console.log('📊 轮询响应状态码:', res.statusCode);
						console.log('📦 轮询响应数据:', JSON.stringify(res.data, null, 2));

						if (res.statusCode !== 200) {
							console.error('❌ 轮询失败，状态码:', res.statusCode);
							console.error('❌ 错误信息:', res.data);
							reject(new Error(`轮询失败 (${res.statusCode}): ${res.data.msg || '未知错误'}`));
							return;
						}

						// 检查响应格式
						if (!res.data || !res.data.data) {
							console.error('❌ 轮询响应格式错误:', res.data);
							reject(new Error('轮询响应格式错误'));
							return;
						}

						const status = res.data.data.status;
						console.log('📊 对话状态:', status);

						if (status === 'completed') {
							console.log('✅ 对话已完成');
							resolve();
						} else if (status === 'failed') {
							console.error('❌ 对话失败');
							reject(new Error('对话处理失败'));
						} else if (status === 'requires_action') {
							console.error('❌ 对话需要额外操作');
							reject(new Error('对话需要额外操作'));
						} else if (status === 'in_progress' || status === 'created') {
							// 继续轮询
							if (pollCount >= maxPolls) {
								console.error('❌ 轮询超时');
								reject(new Error('轮询超时，对话未完成'));
							} else {
								const nextInterval = getPollInterval(pollCount + 1);
								console.log(`⏳ 对话进行中，${nextInterval}ms 后继续轮询...`);
								setTimeout(poll, nextInterval);
							}
						} else {
							console.warn('⚠️ 未知状态:', status);
							// 继续轮询
							if (pollCount >= maxPolls) {
								reject(new Error('轮询超时'));
							} else {
								const nextInterval = getPollInterval(pollCount + 1);
								setTimeout(poll, nextInterval);
							}
						}
					},
					fail: (err) => {
						console.error('❌ 轮询请求失败:', err);
						reject(new Error('轮询请求失败: ' + err.errMsg));
					}
				});
			};

			// 开始轮询
			poll();
		});
	},

	/**
	 * 步骤 3: 获取完整消息列表
	 * @param {string} chatId - 对话ID
	 * @returns {Promise<string>} AI回复内容
	 */
	_getMessageList: function (chatId) {
		return new Promise((resolve, reject) => {
			const { apiKey, message_list_Url, timeout } = CozeConfig;

			console.log('\n========== 步骤 3: 获取消息列表 ==========');
			console.log('📍 请求地址:', message_list_Url);
			console.log('🆔 Chat ID:', chatId);
			console.log('💬 Conversation ID:', this.data.cozeConversationId);

			// 构造完整的 URL（使用 RESTful 路径参数）
			// 格式：/v3/chat/message/list?conversation_id=xxx&chat_id=xxx
			const listUrl = `https://api.coze.cn/v3/chat/message/list?conversation_id=${this.data.cozeConversationId}&chat_id=${chatId}`;
			console.log('📍 完整URL:', listUrl);

			wx.request({
				url: listUrl,
				method: 'GET',
				timeout: timeout,
				header: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${apiKey}`,
				},
				success: (res) => {
					console.log('📊 状态码:', res.statusCode);
					console.log('📦 响应数据:', JSON.stringify(res.data, null, 2));

					if (res.statusCode !== 200) {
						console.error('❌ 获取消息列表失败，状态码:', res.statusCode);
						console.error('❌ 错误信息:', res.data);
						reject(new Error(`获取消息列表失败 (${res.statusCode}): ${res.data.msg || '未知错误'}`));
						return;
					}

					// 检查响应格式
					if (!res.data || !res.data.data) {
						console.error('❌ 响应格式错误:', res.data);
						reject(new Error('响应格式错误'));
						return;
					}

					// 从消息列表中找到 AI 的回复
					const messages = res.data.data || [];
					console.log('📋 消息数量:', messages.length);

					// 🔍 详细输出每条消息的结构，查找推荐问题字段
					console.log('\n========== 📋 消息列表详细信息 ==========');
					messages.forEach((msg, index) => {
						console.log(`\n消息 ${index + 1}:`);
						console.log('  - role:', msg.role);
						console.log('  - type:', msg.type);
						console.log('  - content:', msg.content ? msg.content.substring(0, 100) + '...' : 'null');

						// 🔍 特别检查 follow_up 字段
						if (msg.follow_up) {
							console.log('  - ✅ 发现 follow_up 字段!');
							console.log('  - follow_up 类型:', typeof msg.follow_up);
							console.log('  - follow_up 内容:', JSON.stringify(msg.follow_up, null, 2));
						}

						console.log('  - 完整消息对象:', JSON.stringify(msg, null, 2));
					});
					console.log('==========================================\n');

					// 查找 role === 'assistant' 且 type === 'answer' 的消息
					const assistantMessage = messages.find(msg =>
						msg.role === 'assistant' && msg.type === 'answer'
					);

					if (!assistantMessage) {
						console.error('❌ 未找到 AI 回复消息');
						reject(new Error('未找到 AI 回复'));
						return;
					}

					const answer = assistantMessage.content;
					console.log('✅ 找到 AI 回复:', answer);

					// 🔍 查找推荐问题（所有 type === 'follow_up' 的消息）
					let suggestedQuestions = null;

					console.log('\n========== 🔍 查找推荐问题 ==========');

					// 查找所有 type === 'follow_up' 的消息（与 answer 同级）
					const followUpMessages = messages.filter(msg =>
						msg.role === 'assistant' && msg.type === 'follow_up'
					);

					console.log(`📊 找到 ${followUpMessages.length} 条 follow_up 消息`);

					if (followUpMessages.length > 0) {
						// 提取每条消息的 content 字段，组成推荐问题数组
						suggestedQuestions = followUpMessages
							.map(msg => msg.content)
							.filter(content => content && content.trim()); // 过滤空内容

						console.log('✅ 提取的推荐问题列表:');
						suggestedQuestions.forEach((question, index) => {
							console.log(`  ${index + 1}. ${question}`);
						});

						// 验证结果
						if (suggestedQuestions.length === 0) {
							console.log('⚠️ 所有 follow_up 消息的 content 都为空');
							suggestedQuestions = null;
						} else {
							console.log(`✅ 成功获取 ${suggestedQuestions.length} 个推荐问题`);
						}
					} else {
						console.log('ℹ️ 未找到 type === "follow_up" 的消息');
					}

					console.log('==========================================\n');

					// 更新界面显示
					const messageIndex = this.data.currentMessageIndex;
					if (messageIndex !== undefined && messageIndex >= 0) {
						this._updateMessage(messageIndex, answer, false, suggestedQuestions);
					}

					// 🚀 优化：异步保存助手消息到数据库（不阻塞界面更新）
					this._saveAssistantMessageAsync(answer, assistantMessage.id);

					resolve(answer);
				},
				fail: (err) => {
					console.error('❌ 获取消息列表失败:', err);
					reject(new Error('获取消息列表失败: ' + err.errMsg));
				}
			});
		});
	},

	/**
	 * 旧的流式实现（已废弃，保留作为参考）
	 */
	_sendMessageToCozeStreaming_DEPRECATED: function (question) {
		return new Promise((resolve, reject) => {
			let fullAnswer = ''; // 累积完整的AI回复
			let messageIndex = -1; // AI消息在messages数组中的索引
			let buffer = ''; // 用于累积不完整的数据块
			let hasError = false;
			let currentEvent = ''; // 当前事件类型
			let chunkCount = 0; // 收到的数据块计数
			let uid = 'req_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9); // 生成唯一请求ID

			const { apiKey, botId, message_create_Url, timeout } = CozeConfig;

			// 超时控制
			let timeoutTimer = setTimeout(() => {
				if (!hasError) {
					hasError = true;
					console.error('❌ 请求超时，未收到任何数据');
					reject(new Error('请求超时'));
				}
			}, timeout);

			// 预先创建AI消息占位符
			messageIndex = this._addMessage('assistant', '正在思考...', true);

			console.log('🚀 准备发送流式请求');
			console.log('🆔 请求ID:', uid);
			console.log('📍 API端点:', message_create_Url);
			console.log('🤖 Bot ID:', botId);
			console.log('💬 会话ID:', this.data.cozeConversationId);
			console.log('❓ 问题:', question);

			let requestData = {
				bot_id: botId,
				user_id: '123456',
				conversation_id: this.data.cozeConversationId,
				additional_messages: [
					{
						role: 'user',
						content: question,
						content_type: 'text'
					}
				],
				stream: true, // 启用流式响应
				auto_save_history: true // 自动保存历史
			};

			console.log('\n========== 发送请求（已废弃） ==========');
			console.log('📍 请求地址:', message_create_Url);
			console.log('📦 请求数据:', JSON.stringify(requestData, null, 2));

			wx.request({
				url: message_create_Url,
				method: 'POST',
				timeout: timeout,
				enableChunked: true, // 启用分块传输
				responseType: 'arraybuffer', // 🔥 关键：确保以ArrayBuffer格式接收数据，这样onChunkReceived才会触发！
				header: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${apiKey}`,
				},
				data: requestData,
				// 接收流式数据块
				onChunkReceived: (res) => {
					try {
						chunkCount++;
						console.log(`\n========== 收到第 ${chunkCount} 个数据块 ==========`);

						// 重置超时计时器（收到数据说明连接正常）
						clearTimeout(timeoutTimer);
						timeoutTimer = setTimeout(() => {
							if (!hasError) {
								hasError = true;
								console.error('❌ 数据接收超时');
								reject(new Error('数据接收超时'));
							}
						}, timeout);

						// 打印原始数据信息
						console.log('📦 原始数据类型:', typeof res.data);
						console.log('📦 原始数据:', res.data);

						let chunk = '';

						// 判断数据类型并转换
						if (typeof res.data === 'string') {
							// 如果是字符串，直接使用
							console.log('✅ 数据已经是字符串格式');
							chunk = res.data;
						} else if (res.data instanceof ArrayBuffer) {
							// 如果是 ArrayBuffer，需要转换
							console.log('📦 原始 ArrayBuffer 字节长度:', res.data.byteLength);

							// 打印 ArrayBuffer 的十六进制表示（前100字节）
							let uint8Array = new Uint8Array(res.data);
							let hexStr = '';
							for (let i = 0; i < Math.min(100, uint8Array.length); i++) {
								hexStr += uint8Array[i].toString(16).padStart(2, '0') + ' ';
							}
							console.log('📦 原始字节（十六进制，前100字节）:', hexStr);

							// 将ArrayBuffer转换为字符串
							chunk = this._arrayBufferToString(res.data);
						} else {
							console.error('❌ 未知的数据类型:', Object.prototype.toString.call(res.data));
							chunk = String(res.data);
						}

						console.log('📦 转换后的字符串内容:', chunk);
						console.log('📏 转换后的字符串长度:', chunk.length);
						console.log('📦 完整chunk内容:\n' + chunk);
						console.log('📦 chunk内容（JSON格式）:', JSON.stringify(chunk));

						// 累积到buffer中
						buffer += chunk;
						console.log('📚 累积buffer内容:', buffer);
						console.log('📚 累积buffer长度:', buffer.length);

						// 按行分割处理SSE数据
						let lines = buffer.split('\n');
						console.log('📋 分割后的行数:', lines.length);

						// 保留最后一个可能不完整的行
						buffer = lines.pop() || '';
						console.log('💾 保留的不完整行:', buffer);

						for (let line of lines) {
							line = line.trim();

							// 跳过空行
							if (!line) {
								continue;
							}

							console.log('📝 处理行:', line);

							// 处理事件类型: event:xxx 或 event: xxx
							if (line.startsWith('event:')) {
								currentEvent = line.substring(6).trim();
								console.log('🎯 事件类型:', currentEvent);
								continue;
							}

							// 处理SSE格式: data:{...} 或 data: {...}
							if (line.startsWith('data:')) {
								let jsonStr = line.substring(5).trim();
								console.log('📄 提取的JSON字符串:', jsonStr);
								console.log('📄 JSON字符串长度:', jsonStr.length);

								// 检查是否是结束标记
								if (jsonStr === '[DONE]') {
									console.log('✅ 流式传输完成标记');
									continue;
								}

								try {
									let eventData = JSON.parse(jsonStr);
									console.log('📊 解析的事件数据（完整）:', JSON.stringify(eventData, null, 2));
									console.log('📊 事件数据字段:', Object.keys(eventData));
									console.log('🏷️ 当前事件类型:', currentEvent);

									// 打印关键字段
									if (eventData.content) {
										console.log('💬 content字段:', eventData.content);
									}
									if (eventData.type) {
										console.log('🏷️ type字段:', eventData.type);
									}
									if (eventData.role) {
										console.log('👤 role字段:', eventData.role);
									}

									// 根据事件类型处理数据
									if (currentEvent === 'conversation.message.delta') {
										// 增量消息内容
										console.log('🔄 处理增量消息');
										let deltaText = this._extractDeltaText(eventData);
										console.log('📝 提取的增量文本:', deltaText);

										if (deltaText) {
											fullAnswer += deltaText;

											// 实时更新界面
											this._updateMessage(messageIndex, fullAnswer, true);

											console.log('✅ 累积回复长度:', fullAnswer.length);
										} else {
											console.warn('⚠️ 未能提取增量文本，事件数据:', JSON.stringify(eventData));
										}
									} else if (currentEvent === 'conversation.message.completed') {
										// 消息完成事件
										console.log('✅ 消息完成事件:', JSON.stringify(eventData));

										// 如果是answer类型的消息，表示AI回复完成
										if (eventData.type === 'answer' && eventData.content) {
											// 使用完整的content替换累积的内容（更准确）
											fullAnswer = eventData.content;
											this._updateMessage(messageIndex, fullAnswer, true);
											console.log('✅ AI回复完成，最终内容长度:', fullAnswer.length);
										}
									} else if (currentEvent === 'conversation.chat.completed') {
										// 对话完成事件
										console.log('✅ 对话完成事件');
									} else if (currentEvent === 'error') {
										// 错误事件
										console.error('❌ 收到错误事件:', eventData);
										hasError = true;
										clearTimeout(timeoutTimer);
										reject(new Error(eventData.error_message || '流式传输出错'));
									} else {
										// 未知事件类型
										console.warn('⚠️ 未知事件类型:', currentEvent, '数据:', JSON.stringify(eventData));
									}

								} catch (parseErr) {
									console.warn('⚠️ 解析JSON失败:', jsonStr, parseErr);
								}
							}
						}
					} catch (err) {
						console.error('❌ 处理数据块时出错:', err);
					}
				},
				success: (res) => {
					clearTimeout(timeoutTimer);
					console.log('\n========== 流式请求完成 ==========');
					console.log('📊 状态码:', res.statusCode);
					console.log('📦 总共收到数据块数量:', chunkCount);
					console.log('📝 累积的完整回复长度:', fullAnswer.length);
					console.log('📦 响应头:', JSON.stringify(res.header, null, 2));
					console.log('📦 响应数据类型:', typeof res.data);

					// 检查响应头中是否有 Transfer-Encoding: chunked
					const transferEncoding = res.header['Transfer-Encoding'] || res.header['transfer-encoding'];
					console.log('📦 Transfer-Encoding:', transferEncoding);

					// 如果没有收到chunk，打印完整响应数据
					if (chunkCount === 0) {
						console.error('\n⚠️⚠️⚠️ 没有收到任何chunk！⚠️⚠️⚠️');
						console.error('📦 res.data 类型:', typeof res.data);
						console.error('📦 res.data 长度:', res.data ? res.data.length || res.data.byteLength : 0);
						console.error('📦 res.data 内容（前1000字符）:', typeof res.data === 'string' ? res.data.substring(0, 1000) : res.data);

						// 尝试解析完整响应
						if (typeof res.data === 'string') {
							console.log('🔄 尝试解析完整的SSE响应...');
							fullAnswer = this._parseSSEResponse(res.data);
							console.log('✅ 解析结果:', fullAnswer);
						}
					}

					// 清理 lastArrayBuffer
					if (this.data.lastArrayBuffer[uid]) {
						let tempBuffer = { ...this.data.lastArrayBuffer };
						delete tempBuffer[uid];
						this.setData({ lastArrayBuffer: tempBuffer });
						console.log('🧹 清理未完成的字节数据');
					}

					if (hasError) {
						console.log('⚠️ 已处理过错误，忽略success回调');
						return;
					}

					if (res.statusCode !== 200) {
						hasError = true;
						console.error('❌ HTTP状态码错误:', res.statusCode);
						console.error('❌ 响应数据:', res.data);
						reject(new Error(`发送消息失败 (${res.statusCode})`));
						return;
					}

					// 验证是否收到了回复
					if (!fullAnswer || fullAnswer.trim() === '') {
						console.error('❌ 未收到AI回复内容');
						console.error('❌ fullAnswer:', fullAnswer);
						console.error('❌ 收到的数据块数量:', chunkCount);
						hasError = true;
						reject(new Error('AI返回内容为空'));
						return;
					}

					console.log('✅ 流式传输完成，完整回复:', fullAnswer);
					resolve(fullAnswer);
				},
				fail: (err) => {
					clearTimeout(timeoutTimer);
					console.log('\n========== 流式请求失败 ==========');

					// 清理 lastArrayBuffer
					if (this.data.lastArrayBuffer[uid]) {
						let tempBuffer = { ...this.data.lastArrayBuffer };
						delete tempBuffer[uid];
						this.setData({ lastArrayBuffer: tempBuffer });
						console.log('🧹 清理未完成的字节数据');
					}

					if (hasError) {
						console.log('⚠️ 已处理过错误，忽略fail回调');
						return;
					}

					hasError = true;
					console.error('❌ Coze API网络请求失败');
					console.error('❌ 错误对象:', err);
					console.error('❌ 错误消息:', err.errMsg);
					console.error('❌ 收到的数据块数量:', chunkCount);

					// 详细的错误信息
					let errorMsg = '网络请求失败';
					if (err.errMsg) {
						if (err.errMsg.includes('timeout')) {
							errorMsg = '请求超时，请检查网络连接';
						} else if (err.errMsg.includes('fail')) {
							errorMsg = '网络连接失败，请检查网络设置';
						} else {
							errorMsg = err.errMsg;
						}
					}

					reject(new Error(errorMsg));
				}
			});
		});
	},

	/**
	 * 辅助方法：添加消息到界面
	 */
	_addMessage: function (role, content, isLoading = false) {
		let messages = this.data.messages;
		const now = new Date();
		const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

		messages.push({
			role: role,
			content: content,
			isLoading: isLoading,
			time: timeStr
		});
		this.setData({ messages });
		this._scrollToBottom();
		return messages.length - 1; // 返回消息索引
	},

	/**
	 * 辅助方法：更新消息内容
	 * @param {number} index - 消息索引
	 * @param {string} content - 消息内容
	 * @param {boolean} isLoading - 是否正在加载
	 * @param {Array} suggestedQuestions - 推荐问题列表（可选）
	 */
	_updateMessage: function (index, content, isLoading = false, suggestedQuestions = null) {
		let messages = this.data.messages;
		if (index >= 0 && index < messages.length) {
			messages[index].content = content;
			messages[index].isLoading = isLoading;

			// 如果提供了推荐问题，添加到消息对象中
			if (suggestedQuestions && Array.isArray(suggestedQuestions) && suggestedQuestions.length > 0) {
				messages[index].suggestedQuestions = suggestedQuestions;
				console.log('💡 为消息添加推荐问题:', suggestedQuestions);
			}

			this.setData({ messages });
			this._scrollToBottom();
		}
	},

	/**
	 * 辅助方法：滚动到底部
	 */
	_scrollToBottom: function () {
		this.setData({
			scrollToView: 'msg-' + (this.data.messages.length - 1)
		});
	},

	// ==================== 以下是废弃的流式实现代码，保留作为参考 ====================

	/**
	 * 旧的辅助方法（已废弃，保留作为参考）
	 */
	_arrayBufferToString_DEPRECATED: function (buffer) {
		// 如果已经是字符串，直接返回
		if (typeof buffer === 'string') {
			return buffer;
		}

		try {
			// � 优先使用 TextDecoder（最可靠的方式）
			const decoder = new TextDecoder('utf-8');
			const text = decoder.decode(new Uint8Array(buffer));
			return text;
		} catch (err) {
			console.warn('⚠️ TextDecoder 不可用，使用手动解码');

			// 降级方案：手动解码 UTF-8
			const bytes = new Uint8Array(buffer);
			let result = '';
			let i = 0;

			while (i < bytes.length) {
				if (bytes[i] < 128) {
					// ASCII 字符
					result += String.fromCharCode(bytes[i]);
					i++;
				} else if (bytes[i] >= 192 && bytes[i] < 224) {
					// 2字节 UTF-8
					if (i + 1 < bytes.length) {
						const code = ((bytes[i] & 0x1f) << 6) | (bytes[i + 1] & 0x3f);
						result += String.fromCharCode(code);
						i += 2;
					} else {
						i++; // 不完整字符，跳过
					}
				} else if (bytes[i] >= 224 && bytes[i] < 240) {
					// 3字节 UTF-8（中文）
					if (i + 2 < bytes.length) {
						const code = ((bytes[i] & 0x0f) << 12) |
						           ((bytes[i + 1] & 0x3f) << 6) |
						           (bytes[i + 2] & 0x3f);
						result += String.fromCharCode(code);
						i += 3;
					} else {
						i++; // 不完整字符，跳过
					}
				} else if (bytes[i] >= 240) {
					// 4字节 UTF-8
					if (i + 3 < bytes.length) {
						const codePoint = ((bytes[i] & 0x07) << 18) |
						                ((bytes[i + 1] & 0x3f) << 12) |
						                ((bytes[i + 2] & 0x3f) << 6) |
						                (bytes[i + 3] & 0x3f);

						// UTF-16 代理对
						const highSurrogate = Math.floor((codePoint - 0x10000) / 0x400) + 0xD800;
						const lowSurrogate = ((codePoint - 0x10000) % 0x400) + 0xDC00;
						result += String.fromCharCode(highSurrogate, lowSurrogate);
						i += 4;
					} else {
						i++; // 不完整字符，跳过
					}
				} else {
					i++; // 无效字节，跳过
				}
			}

			return result;
		}
	},

	/**
	 * 解析完整的SSE响应（当onChunkReceived不触发时使用）
	 */
	_parseSSEResponse: function (sseData) {
		console.log('🔍 开始解析完整SSE响应');
		console.log('📦 SSE数据长度:', sseData.length);

		let fullAnswer = '';
		let lines = sseData.split('\n');
		let currentEvent = '';

		console.log('📋 总行数:', lines.length);

		for (let line of lines) {
			line = line.trim();
			if (!line) continue;

			if (line.startsWith('event:')) {
				currentEvent = line.substring(6).trim();
				console.log('🎯 事件类型:', currentEvent);
				continue;
			}

			if (line.startsWith('data:')) {
				let jsonStr = line.substring(5).trim();

				if (jsonStr === '[DONE]') {
					console.log('✅ 遇到结束标记');
					break;
				}

				try {
					let eventData = JSON.parse(jsonStr);
					console.log('📊 事件数据:', JSON.stringify(eventData));

					if (currentEvent === 'conversation.message.delta') {
						if (eventData.content) {
							fullAnswer += eventData.content;
							console.log('✅ 累积文本:', fullAnswer);
						}
					} else if (currentEvent === 'conversation.message.completed') {
						if (eventData.type === 'answer' && eventData.content) {
							fullAnswer = eventData.content;
							console.log('✅ 完整回复:', fullAnswer);
						}
					}
				} catch (e) {
					console.error('❌ JSON解析失败:', e, jsonStr);
				}
			}
		}

		console.log('🎉 解析完成，最终文本:', fullAnswer);
		return fullAnswer;
	},

	/**
	 * 从事件数据中提取增量文本
	 * 根据Coze API的实际响应格式调整
	 */
	_extractDeltaText: function (eventData) {
		console.log('🔍 尝试提取增量文本，事件数据结构:', Object.keys(eventData));

		// 根据 Coze API 文档，conversation.message.delta 事件的数据格式
		// 优先检查 content 字段
		if (eventData.content) {
			console.log('✅ 从 eventData.content 提取:', eventData.content);
			return eventData.content;
		}

		// 检查 delta.content
		if (eventData.delta && eventData.delta.content) {
			console.log('✅ 从 eventData.delta.content 提取:', eventData.delta.content);
			return eventData.delta.content;
		}

		// 检查 delta.text
		if (eventData.delta && eventData.delta.text) {
			console.log('✅ 从 eventData.delta.text 提取:', eventData.delta.text);
			return eventData.delta.text;
		}

		// 检查 text
		if (eventData.text) {
			console.log('✅ 从 eventData.text 提取:', eventData.text);
			return eventData.text;
		}

		// 检查 message.content
		if (eventData.message && eventData.message.content) {
			console.log('✅ 从 eventData.message.content 提取:', eventData.message.content);
			return eventData.message.content;
		}

		// 检查 OpenAI 格式 (choices[0].delta.content)
		if (eventData.choices && eventData.choices[0] && eventData.choices[0].delta) {
			let content = eventData.choices[0].delta.content || '';
			if (content) {
				console.log('✅ 从 eventData.choices[0].delta.content 提取:', content);
			}
			return content;
		}

		console.warn('⚠️ 无法从事件数据中提取文本，完整数据:', JSON.stringify(eventData));
		return '';
	},

	/**
	 * 非流式发送消息（备用方案）
	 * 根据 Coze API v3/chat 官方文档实现
	 */
	_sendMessageToCozeNonStream: async function (question) {
		console.log('使用非流式模式发送消息');

		let { apiKey, botId, message_create_Url, timeout } = CozeConfig;

		return new Promise((resolve, reject) => {
			let timeoutTimer = setTimeout(() => {
				reject(new Error('请求超时'));
			}, timeout);

			wx.request({
				url: message_create_Url,
				method: 'POST',
				timeout: timeout,
				header: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${apiKey}`
				},
				data: {
					bot_id: botId,
					user_id: '123456',
					conversation_id: this.data.cozeConversationId,
					additional_messages: [
						{
							role: 'user',
							content: question,
							content_type: 'text'
						}
					],
					stream: false,
					auto_save_history: true
				},
				success: (res) => {
					clearTimeout(timeoutTimer);
					console.log('非流式API响应:', res);

					if (res.statusCode !== 200) {
						reject(new Error(`发送消息失败 (${res.statusCode})`));
						return;
					}

					// Coze API v3/chat 非流式响应返回的是对话元数据
					// 需要通过 conversation_id 和 chat_id 查询消息详情
					console.log('非流式响应数据:', res.data);

					// 非流式模式下，响应只包含对话状态
					// 实际消息需要通过查询接口获取
					// 这里简化处理，建议使用流式模式
					if (res.data && res.data.data) {
						let chatId = res.data.data.id;
						let conversationId = res.data.data.conversation_id;

						console.log('对话ID:', chatId);
						console.log('会话ID:', conversationId);

						// TODO: 实现轮询查询消息详情的逻辑
						// 目前非流式模式不完整，建议使用流式模式
						reject(new Error('非流式模式需要额外的查询接口，请使用流式模式'));
					} else {
						reject(new Error('API响应格式错误'));
					}
				},
				fail: (err) => {
					clearTimeout(timeoutTimer);
					console.error('非流式请求失败:', err);

					let errorMsg = '网络请求失败';
					if (err.errMsg) {
						if (err.errMsg.includes('timeout')) {
							errorMsg = '请求超时';
						} else if (err.errMsg.includes('fail')) {
							errorMsg = '网络连接失败';
						} else {
							errorMsg = err.errMsg;
						}
					}

					reject(new Error(errorMsg));
				}
			});
		});
	},



	/**
	 * 异步保存用户消息到数据库（无 Toast 提示，不阻塞主流程）
	 * 用于优化用户体验，让界面立即响应
	 */
	_saveUserMessageAsync: function (content) {
		// 不使用 async/await，让保存操作在后台异步执行
		const params = {
			conversationId: this.data.conversationId,
			content: content
		};

		// 使用 callCloudSumbitAsync 或设置 hint: false 来禁用 Toast
		cloudHelper.callCloudSumbit('ai_conversation/save_user_message', params, {
			hint: false  // 🔥 关键：禁用 Toast 提示
		}).then(() => {
			console.log('✅ 用户消息已保存到数据库');
		}).catch(err => {
			console.error('❌ 保存用户消息失败（不影响用户体验）:', err);
			// 不抛出错误，不影响用户继续对话
		});
	},

	/**
	 * 异步保存 AI 回复到数据库（无 Toast 提示，不阻塞主流程）
	 */
	_saveAssistantMessageAsync: function (content, messageId) {
		const params = {
			conversationId: this.data.conversationId,
			content: content,
			tokens: 0,  // Coze API 可能不返回 token 数
			cozeMessageId: messageId || ''
		};

		cloudHelper.callCloudSumbit('ai_conversation/save_assistant_message', params, {
			hint: false  // 🔥 关键：禁用 Toast 提示
		}).then(() => {
			console.log('✅ AI 回复已保存到数据库');
		}).catch(err => {
			console.error('❌ 保存 AI 回复失败（不影响用户体验）:', err);
			// 不抛出错误，不影响用户继续对话
		});
	},

	/**
	 * 保存用户消息到数据库（旧版，带 Toast 提示）
	 * 保留用于需要明确反馈的场景
	 */
	_saveUserMessage: async function (content) {
		try {
			let params = {
				conversationId: this.data.conversationId,
				content: content
			};

			await cloudHelper.callCloudSumbit('ai_conversation/save_user_message', params, {
				title: '发送中'
			});

			console.log('用户消息保存成功');
		} catch (err) {
			console.error('保存用户消息失败:', err);
			throw err;
		}
	},

	/**
	 * 保存AI回复到数据库（旧版，带 Toast 提示）
	 * 保留用于需要明确反馈的场景
	 */
	_saveAssistantMessage: async function (content, tokens) {
		try {
			let params = {
				conversationId: this.data.conversationId,
				content: content,
				tokens: tokens
			};

			await cloudHelper.callCloudSumbit('ai_conversation/save_assistant_message', params, {
				title: '保存中'
			});

			console.log('AI回复保存成功');
		} catch (err) {
			console.error('保存AI回复失败:', err);
			throw err;
		}
	},

	/**
	 * 保存问答记录到数据库（旧版 - 保留兼容）
	 */
	_saveQa: async function (question, answer, responseTime) {
		try {
			let params = {
				question,
				answer,
				responseTime,
				tokens: 0 // Coze API可能不返回token数，设为0
			};
			
			await cloudHelper.callCloudSumbit('ai_qa/ask', params);
		} catch (err) {
			console.error('保存问答记录失败:', err);
		}
	},



	/**
	 * 查看历史记录 - 打开侧边栏
	 */
	bindHistoryTap: async function () {
		console.log('📝 打开历史对话侧边栏');

		try {
			// 显示加载提示
			wx.showLoading({
				title: '加载中...',
				mask: true
			});

			// 加载会话列表
			await this._loadConversationList();

			// 显示侧边栏
			this.setData({
				showHistorySidebar: true
			});

			wx.hideLoading();
		} catch (err) {
			console.error('❌ 加载会话列表失败:', err);
			wx.hideLoading();
			wx.showToast({
				title: err.message || '加载失败',
				icon: 'none'
			});
		}
	},

	/**
	 * 加载会话列表
	 */
	_loadConversationList: async function () {
		console.log('📋 开始加载会话列表');

		try {
			// 调用云函数获取会话列表
			let result = await cloudHelper.callCloudData('ai_conversation/my_list', {
				page: 1,
				size: 50,
				orderBy: {
					'CONVERSATION_EDIT_TIME': 'desc' // 按最后编辑时间倒序
				}
			}, {
				title: '加载中...'
			});

			console.log('✅ 会话列表加载成功:', result);

			// 处理会话列表数据
			let conversationList = result.list || [];

			// 为每个会话添加格式化的时间字符串
			conversationList = conversationList.map(item => {
				// 格式化时间
				const addTime = new Date(item.CONVERSATION_ADD_TIME);
				const editTime = new Date(item.CONVERSATION_EDIT_TIME);
				const now = new Date();

				// 判断是今天、昨天还是更早
				let timeStr = '';
				const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
				const itemDate = new Date(editTime.getFullYear(), editTime.getMonth(), editTime.getDate());
				const diffDays = Math.floor((today - itemDate) / (1000 * 60 * 60 * 24));

				if (diffDays === 0) {
					// 今天：显示时间
					timeStr = `${editTime.getHours().toString().padStart(2, '0')}:${editTime.getMinutes().toString().padStart(2, '0')}`;
				} else if (diffDays === 1) {
					// 昨天
					timeStr = '昨天';
				} else if (diffDays < 7) {
					// 一周内：显示星期
					const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
					timeStr = weekDays[editTime.getDay()];
				} else {
					// 更早：显示日期
					timeStr = `${editTime.getMonth() + 1}-${editTime.getDate()}`;
				}

				return {
					...item,
					timeStr: timeStr
				};
			});

			// 为每个会话加载最后一条消息（可选，用于预览）
			// 注意：这里为了性能考虑，可以选择不加载，或者只加载前几个会话的消息
			// 暂时不加载消息预览，以提升加载速度

			this.setData({
				conversationList: conversationList
			});

			console.log('✅ 会话列表处理完成，共', conversationList.length, '条');
		} catch (err) {
			console.error('❌ 加载会话列表失败:', err);
			throw err;
		}
	},

	/**
	 * 关闭侧边栏
	 */
	closeSidebar: function () {
		console.log('❌ 关闭历史对话侧边栏');
		this.setData({
			showHistorySidebar: false
		});
	},

	/**
	 * 点击会话列表项 - 切换到该会话
	 */
	onConversationItemTap: async function (e) {
		const conversationId = e.currentTarget.dataset.conversationId;
		console.log('🔄 切换到会话:', conversationId);

		// 如果点击的是当前会话，直接关闭侧边栏
		if (conversationId === this.data.conversationId) {
			this.closeSidebar();
			return;
		}

		try {
			// 显示加载提示
			wx.showLoading({
				title: '加载中...',
				mask: true
			});

			// 关闭侧边栏
			this.closeSidebar();

			// 设置当前会话ID
			this.setData({
				conversationId: conversationId,
				messages: [], // 清空当前消息
				question: '' // 清空输入框
			});

			// 加载该会话的消息
			await this._loadConversationMessages();

			wx.hideLoading();

			// 滚动到底部
			setTimeout(() => {
				this._scrollToBottom();
			}, 300);

		} catch (err) {
			console.error('❌ 切换会话失败:', err);
			wx.hideLoading();
			wx.showToast({
				title: err.message || '加载失败',
				icon: 'none'
			});
		}
	},

	/**
	 * 点击 AI 头像 - 跳转到 AI 介绍页面
	 */
	onAiAvatarTap: function () {
		console.log('🤖 点击 AI 头像，跳转到介绍页面');

		wx.navigateTo({
			url: '/projects/club/pages/ai_qa/ai_intro/ai_intro',
			success: () => {
				console.log('✅ 成功跳转到 AI 介绍页面');
			},
			fail: (err) => {
				console.error('❌ 跳转失败:', err);
				wx.showToast({
					title: '跳转失败',
					icon: 'error',
					duration: 2000
				});
			}
		});
	},

	/**
	 * 清空对话
	 */
	bindClearTap: function () {
		wx.showModal({
			title: '提示',
			content: '确定要清空当前对话的显示吗？（不会删除数据库记录）',
			success: (res) => {
				if (res.confirm) {
					this.setData({
						messages: []
					});
					this._addMessage('assistant', '对话已清空，有什么可以帮助您的吗？');
				}
			}
		});
	},

	/**
	 * 新建对话
	 */
	bindNewChatTap: function () {
		wx.showModal({
			title: '提示',
			content: '确定要开始新的对话吗？当前对话将保存到历史记录',
			success: async (res) => {
				if (res.confirm) {
					// 清空当前状态
					this.setData({
						conversationId: '',
						cozeConversationId: '',
						conversationTitle: '新对话',
						messages: []
					});

					// 创建新会话
					await this._createNewConversation();
				}
			}
		});
	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	onPullDownRefresh: function () {
		wx.stopPullDownRefresh();
	}
});

