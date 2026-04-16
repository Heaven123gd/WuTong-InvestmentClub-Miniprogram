/**
 * Notes: AI会话控制器
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-13
 */

const BaseProjectController = require('./base_project_controller.js');
const AiConversationService = require('../service/ai_conversation_service.js');
const AiMessageService = require('../service/ai_message_service.js');
const timeUtil = require('../../../framework/utils/time_util.js');

class AiConversationController extends BaseProjectController {

	/**
	 * 创建新会话
	 */
	async createConversation() {
		// 数据校验
		let rules = {
			cozeConversationId: 'string|must|min:1|max:100|name=Coze会话ID',
			title: 'string|min:1|max:50|name=会话标题',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiConversationService();
		let result = await service.createConversation(
			this._userId,
			input.cozeConversationId,
			input.title || '新对话'
		);

		return result;
	}

	/**
	 * 获取我的会话列表
	 */
	async getMyConversations() {
		// 数据校验
		let rules = {
			search: 'string|min:1|max:30|name=搜索关键词',
			sortType: 'string|name=搜索类型',
			sortVal: 'string|name=搜索类型值',
			orderBy: 'object|name=排序',
			page: 'int|default=1',
			size: 'int|default=20',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiConversationService();
		let result = await service.getMyConversations(this._userId, input);

		return result;
	}

	/**
	 * 获取会话详情
	 */
	async getConversationDetail() {
		// 数据校验
		let rules = {
			conversationId: 'string|must|min:1|max:50|name=会话ID',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiConversationService();
		let result = await service.getConversationDetail(this._userId, input.conversationId);

		return result;
	}

	/**
	 * 删除会话
	 */
	async deleteConversation() {
		// 数据校验
		let rules = {
			conversationId: 'string|must|min:1|max:50|name=会话ID',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiConversationService();
		let result = await service.deleteConversation(this._userId, input.conversationId);

		return result;
	}

	/**
	 * 更新会话标题
	 */
	async updateConversationTitle() {
		// 数据校验
		let rules = {
			conversationId: 'string|must|min:1|max:50|name=会话ID',
			title: 'string|must|min:1|max:50|name=会话标题',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiConversationService();
		let result = await service.updateConversationTitle(
			this._userId,
			input.conversationId,
			input.title
		);

		return result;
	}

	/**
	 * 保存用户消息
	 */
	async saveUserMessage() {
		// 数据校验
		let rules = {
			conversationId: 'string|must|min:1|max:50|name=会话ID',
			content: 'string|must|min:1|max:2000|name=消息内容',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiMessageService();
		let result = await service.saveUserMessage(
			this._userId,
			input.conversationId,
			input.content
		);

		// 增加会话消息计数
		let conversationService = new AiConversationService();
		await conversationService.incrementMessageCount(input.conversationId);

		return result;
	}

	/**
	 * 保存AI回复消息
	 */
	async saveAssistantMessage() {
		// 数据校验
		let rules = {
			conversationId: 'string|must|min:1|max:50|name=会话ID',
			content: 'string|must|min:1|max:10000|name=AI回复内容',
			tokens: 'int|default=0|name=消耗token数',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiMessageService();
		let result = await service.saveAssistantMessage(
			this._userId,
			input.conversationId,
			input.content,
			input.tokens
		);

		// 增加会话消息计数
		let conversationService = new AiConversationService();
		await conversationService.incrementMessageCount(input.conversationId);

		// 如果是第一条消息，自动生成标题
		let conversation = await conversationService.getConversationDetail(this._userId, input.conversationId);
		if (conversation.CONVERSATION_MESSAGE_COUNT === 1) {
			// 从用户的第一条消息生成标题
			let messageService = new AiMessageService();
			let messages = await messageService.getConversationMessages(this._userId, input.conversationId, { page: 1, size: 1 });
			if (messages.list && messages.list.length > 0) {
				await conversationService.autoGenerateTitle(input.conversationId, messages.list[0].MESSAGE_CONTENT);
			}
		}

		return result;
	}

	/**
	 * 获取会话的消息列表
	 */
	async getConversationMessages() {
		// 数据校验
		let rules = {
			conversationId: 'string|must|min:1|max:50|name=会话ID',
			page: 'int|default=1',
			size: 'int|default=50',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiMessageService();
		let result = await service.getConversationMessages(
			this._userId,
			input.conversationId,
			input
		);

		return result;
	}

	/**
	 * 删除消息
	 */
	async deleteMessage() {
		// 数据校验
		let rules = {
			messageId: 'string|must|min:1|max:50|name=消息ID',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 业务逻辑
		let service = new AiMessageService();
		let result = await service.deleteMessage(this._userId, input.messageId);

		return result;
	}
}

module.exports = AiConversationController;

