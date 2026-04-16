/**
 * Notes: AI会话服务层
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-13
 */

const BaseProjectService = require('./base_project_service.js');
const AiConversationModel = require('../model/ai_conversation_model.js');
const AiMessageModel = require('../model/ai_message_model.js');
const UserModel = require('../model/user_model.js');
const timeUtil = require('../../../framework/utils/time_util.js');
const dataUtil = require('../../../framework/utils/data_util.js');

class AiConversationService extends BaseProjectService {

	/**
	 * 创建新会话
	 * @param {string} userId - 用户ID
	 * @param {string} cozeConversationId - Coze API返回的conversation_id
	 * @param {string} title - 会话标题（可选）
	 */
	async createConversation(userId, cozeConversationId, title = '新对话') {
		console.log('createConversation - userId:', userId, 'cozeConversationId:', cozeConversationId);

		// 参数验证
		if (!userId) {
			this.AppError('用户ID不能为空');
		}

		if (!cozeConversationId) {
			this.AppError('Coze会话ID不能为空');
		}

		// 获取用户信息
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		let userName = user ? user.USER_NAME : '未知用户';

		// 生成唯一ID
		let conversationId = dataUtil.genRandomString(15);

		// 保存会话记录
		let data = {
			CONVERSATION_ID: conversationId,
			CONVERSATION_COZE_ID: cozeConversationId,
			CONVERSATION_USER_ID: userId,
			CONVERSATION_USER_NAME: userName,
			CONVERSATION_TITLE: title,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM,
			CONVERSATION_MESSAGE_COUNT: 0,
		};

		let id = await AiConversationModel.insert(data);

		return {
			id,
			conversationId,
			cozeConversationId,
			title,
			addTime: data.CONVERSATION_ADD_TIME
		};
	}

	/**
	 * 获取用户的会话列表
	 */
	async getMyConversations(userId, {
		search, // 搜索关键词
		sortType, // 排序类型
		sortVal, // 排序值
		orderBy, // 排序字段
		page = 1,
		size = 20
	}) {
		console.log('getMyConversations - userId:', userId);

		// 构建查询条件
		let where = {
			CONVERSATION_USER_ID: userId,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM
		};

		// 搜索条件
		if (search) {
			where.CONVERSATION_TITLE = {
				$regex: '.*' + search,
				$options: 'i'
			};
		}

		// 排序
		orderBy = orderBy || {
			'CONVERSATION_EDIT_TIME': 'desc'
		};

		// 查询
		let result = await AiConversationModel.getList(where, 'CONVERSATION_ID,CONVERSATION_TITLE,CONVERSATION_MESSAGE_COUNT,CONVERSATION_ADD_TIME,CONVERSATION_EDIT_TIME', orderBy, page, size);

		return result;
	}

	/**
	 * 获取会话详情
	 */
	async getConversationDetail(userId, conversationId) {
		console.log('getConversationDetail - userId:', userId, 'conversationId:', conversationId);

		let where = {
			CONVERSATION_ID: conversationId,
			CONVERSATION_USER_ID: userId,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM
		};

		let conversation = await AiConversationModel.getOne(where);
		if (!conversation) {
			this.AppError('会话不存在');
		}

		return conversation;
	}

	/**
	 * 删除会话（软删除）
	 */
	async deleteConversation(userId, conversationId) {
		console.log('deleteConversation - userId:', userId, 'conversationId:', conversationId);

		let where = {
			CONVERSATION_ID: conversationId,
			CONVERSATION_USER_ID: userId
		};

		let conversation = await AiConversationModel.getOne(where);
		if (!conversation) {
			this.AppError('会话不存在');
		}

		// 软删除会话
		await AiConversationModel.edit(conversation._id, {
			CONVERSATION_STATUS: AiConversationModel.STATUS.DEL,
			CONVERSATION_EDIT_TIME: timeUtil.time()
		});

		// 同时软删除该会话下的所有消息
		await AiMessageModel.editMany({
			MESSAGE_CONVERSATION_ID: conversationId
		}, {
			MESSAGE_STATUS: AiMessageModel.STATUS.DEL,
			MESSAGE_EDIT_TIME: timeUtil.time()
		});

		return {
			message: '删除成功'
		};
	}

	/**
	 * 更新会话标题
	 */
	async updateConversationTitle(userId, conversationId, title) {
		console.log('updateConversationTitle - userId:', userId, 'conversationId:', conversationId, 'title:', title);

		if (!title || title.trim().length === 0) {
			this.AppError('标题不能为空');
		}

		if (title.length > 50) {
			this.AppError('标题长度不能超过50字');
		}

		let where = {
			CONVERSATION_ID: conversationId,
			CONVERSATION_USER_ID: userId,
			CONVERSATION_STATUS: AiConversationModel.STATUS.COMM
		};

		let conversation = await AiConversationModel.getOne(where);
		if (!conversation) {
			this.AppError('会话不存在');
		}

		await AiConversationModel.edit(conversation._id, {
			CONVERSATION_TITLE: title.trim(),
			CONVERSATION_EDIT_TIME: timeUtil.time()
		});

		return {
			message: '更新成功',
			title: title.trim()
		};
	}

	/**
	 * 增加会话消息计数
	 */
	async incrementMessageCount(conversationId) {
		let conversation = await AiConversationModel.getOne({
			CONVERSATION_ID: conversationId
		});

		if (conversation) {
			await AiConversationModel.edit(conversation._id, {
				CONVERSATION_MESSAGE_COUNT: conversation.CONVERSATION_MESSAGE_COUNT + 1,
				CONVERSATION_EDIT_TIME: timeUtil.time()
			});
		}
	}

	/**
	 * 自动生成会话标题（从第一条消息）
	 */
	async autoGenerateTitle(conversationId, firstMessage) {
		let title = firstMessage.substring(0, 20);
		if (firstMessage.length > 20) {
			title += '...';
		}

		let conversation = await AiConversationModel.getOne({
			CONVERSATION_ID: conversationId
		});

		if (conversation && conversation.CONVERSATION_TITLE === '新对话') {
			await AiConversationModel.edit(conversation._id, {
				CONVERSATION_TITLE: title,
				CONVERSATION_EDIT_TIME: timeUtil.time()
			});
		}

		return title;
	}
}

module.exports = AiConversationService;

