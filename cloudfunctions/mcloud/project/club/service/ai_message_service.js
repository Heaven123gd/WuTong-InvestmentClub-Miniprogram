/**
 * Notes: AI消息服务层
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-13
 */

const BaseProjectService = require('./base_project_service.js');
const AiMessageModel = require('../model/ai_message_model.js');
const AiConversationModel = require('../model/ai_conversation_model.js');
const UserModel = require('../model/user_model.js');
const timeUtil = require('../../../framework/utils/time_util.js');
const dataUtil = require('../../../framework/utils/data_util.js');

class AiMessageService extends BaseProjectService {

	/**
	 * 保存用户消息
	 * @param {string} userId - 用户ID
	 * @param {string} conversationId - 会话ID
	 * @param {string} content - 消息内容
	 */
	async saveUserMessage(userId, conversationId, content) {
		console.log('saveUserMessage - userId:', userId, 'conversationId:', conversationId);

		// 参数验证
		if (!content || content.trim().length === 0) {
			this.AppError('消息内容不能为空');
		}

		if (content.length > 2000) {
			this.AppError('消息长度不能超过2000字');
		}

		// 敏感词过滤
		if (!this._checkSensitiveWords(content)) {
			this.AppError('消息包含敏感词，请重新输入');
		}

		// 验证会话是否存在
		let conversation = await AiConversationModel.getOne({
			CONVERSATION_ID: conversationId,
			CONVERSATION_USER_ID: userId,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM
		});

		if (!conversation) {
			this.AppError('会话不存在或已被删除');
		}

		// 获取用户信息
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		let userName = user ? user.USER_NAME : '未知用户';

		// 生成唯一ID
		let messageId = dataUtil.genRandomString(15);

		// 保存消息
		let data = {
			MESSAGE_ID: messageId,
			MESSAGE_CONVERSATION_ID: conversationId,
			MESSAGE_USER_ID: userId,
			MESSAGE_USER_NAME: userName,
			MESSAGE_ROLE: AiMessageModel.ROLE.USER,
			MESSAGE_CONTENT: content.trim(),
			MESSAGE_TOKENS: 0,
			MESSAGE_STATUS: AiMessageModel.STATUS.COMM,
		};

		let id = await AiMessageModel.insert(data);

		return {
			id,
			messageId,
			content: data.MESSAGE_CONTENT,
			role: data.MESSAGE_ROLE,
			addTime: data.MESSAGE_ADD_TIME
		};
	}

	/**
	 * 保存AI回复消息
	 * @param {string} userId - 用户ID
	 * @param {string} conversationId - 会话ID
	 * @param {string} content - AI回复内容
	 * @param {number} tokens - 消耗的token数量
	 */
	async saveAssistantMessage(userId, conversationId, content, tokens = 0) {
		console.log('saveAssistantMessage - userId:', userId, 'conversationId:', conversationId);

		// 参数验证
		if (!content || content.trim().length === 0) {
			this.AppError('AI回复内容不能为空');
		}

		// 验证会话是否存在
		let conversation = await AiConversationModel.getOne({
			CONVERSATION_ID: conversationId,
			CONVERSATION_USER_ID: userId,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM
		});

		if (!conversation) {
			this.AppError('会话不存在或已被删除');
		}

		// 获取用户信息
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		let userName = user ? user.USER_NAME : '未知用户';

		// 生成唯一ID
		let messageId = dataUtil.genRandomString(15);

		// 保存消息
		let data = {
			MESSAGE_ID: messageId,
			MESSAGE_CONVERSATION_ID: conversationId,
			MESSAGE_USER_ID: userId,
			MESSAGE_USER_NAME: userName,
			MESSAGE_ROLE: AiMessageModel.ROLE.ASSISTANT,
			MESSAGE_CONTENT: content.trim(),
			MESSAGE_TOKENS: tokens,
			MESSAGE_STATUS: AiMessageModel.STATUS.COMM,
		};

		let id = await AiMessageModel.insert(data);

		return {
			id,
			messageId,
			content: data.MESSAGE_CONTENT,
			role: data.MESSAGE_ROLE,
			tokens: data.MESSAGE_TOKENS,
			addTime: data.MESSAGE_ADD_TIME
		};
	}

	/**
	 * 获取会话的消息列表
	 */
	async getConversationMessages(userId, conversationId, {
		page = 1,
		size = 50
	}) {
		console.log('getConversationMessages - userId:', userId, 'conversationId:', conversationId);

		// 验证会话是否存在且属于该用户
		let conversation = await AiConversationModel.getOne({
			CONVERSATION_ID: conversationId,
			CONVERSATION_USER_ID: userId,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM
		});

		if (!conversation) {
			this.AppError('会话不存在或已被删除');
		}

		// 构建查询条件
		let where = {
			MESSAGE_CONVERSATION_ID: conversationId,
			MESSAGE_STATUS: AiMessageModel.STATUS.COMM
		};

		// 按时间正序排列
		let orderBy = {
			'MESSAGE_ADD_TIME': 'asc'
		};

		// 查询
		let result = await AiMessageModel.getList(
			where,
			'MESSAGE_ID,MESSAGE_ROLE,MESSAGE_CONTENT,MESSAGE_TOKENS,MESSAGE_ADD_TIME',
			orderBy,
			page,
			size
		);

		return result;
	}

	/**
	 * 删除消息（软删除）
	 */
	async deleteMessage(userId, messageId) {
		console.log('deleteMessage - userId:', userId, 'messageId:', messageId);

		let where = {
			MESSAGE_ID: messageId,
			MESSAGE_USER_ID: userId
		};

		let message = await AiMessageModel.getOne(where);
		if (!message) {
			this.AppError('消息不存在');
		}

		// 软删除
		await AiMessageModel.edit(message._id, {
			MESSAGE_STATUS: AiMessageModel.STATUS.DEL,
			MESSAGE_EDIT_TIME: timeUtil.time()
		});

		return {
			message: '删除成功'
		};
	}

	/**
	 * 检查敏感词
	 */
	_checkSensitiveWords(text) {
		// 敏感词列表（可以从配置文件或数据库读取）
		const sensitiveWords = [
			'政治', '暴力', '色情', '赌博', '毒品',
			'反动', '邪教', '恐怖', '分裂', '造谣'
		];

		for (let word of sensitiveWords) {
			if (text.includes(word)) {
				return false;
			}
		}
		return true;
	}
}

module.exports = AiMessageService;

