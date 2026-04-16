/**
 * Notes: AI问答控制器
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-12
 */

const BaseProjectController = require('./base_project_controller.js');
const AiQaService = require('../service/ai_qa_service.js');

class AiQaController extends BaseProjectController {

	/**
	 * 提交问题并保存记录
	 * 注意：AI调用在前端完成，这里只负责保存
	 */
	async askQuestion() {
		// 数据校验
		let rules = {
			question: 'must|string|min:1|max:500',
			answer: 'string|max:5000',
			responseTime: 'int',
			tokens: 'int'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AiQaService();
		return await service.askQuestion(
			this._userId,
			input.question,
			input.answer || '',
			input.responseTime || 0,
			input.tokens || 0
		);
	}

	/**
	 * 获取我的问答历史列表
	 */
	async getMyQaList() {
		// 数据校验
		let rules = {
			search: 'string|min:1|max:30|name=搜索条件',
			sortType: 'string|name=搜索类型',
			sortVal: 'name=搜索类型值',
			orderBy: 'object|name=排序',
			page: 'must|int|default=1',
			size: 'int',
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AiQaService();
		let result = await service.getMyQaList(this._userId, input);

		// 数据格式化
		let list = result.list;
		for (let k = 0; k < list.length; k++) {
			list[k].AI_QA_ADD_TIME = this.fmtTimestamp(list[k].AI_QA_ADD_TIME, 'yyyy-MM-dd hh:mm');
		}

		return result;
	}

	/**
	 * 获取问答详情
	 */
	async getQaDetail() {
		// 数据校验
		let rules = {
			id: 'must|id'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AiQaService();
		let qa = await service.getQaDetail(this._userId, input.id);

		// 格式化时间
		qa.AI_QA_ADD_TIME = this.fmtTimestamp(qa.AI_QA_ADD_TIME, 'yyyy-MM-dd hh:mm:ss');

		return qa;
	}

	/**
	 * 收藏/取消收藏问答
	 */
	async toggleFav() {
		// 数据校验
		let rules = {
			id: 'must|id'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AiQaService();
		return await service.toggleFav(this._userId, input.id);
	}

	/**
	 * 评分问答
	 */
	async rateQa() {
		// 数据校验
		let rules = {
			id: 'must|id',
			rating: 'must|int|min:0|max:5'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AiQaService();
		return await service.rateQa(this._userId, input.id, input.rating);
	}

	/**
	 * 删除问答记录
	 */
	async delQa() {
		// 数据校验
		let rules = {
			id: 'must|id'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AiQaService();
		return await service.delQa(this._userId, input.id);
	}

	/**
	 * 获取今日剩余提问次数
	 */
	async getRemainingQuota() {
		let service = new AiQaService();
		return await service.getRemainingQuota(this._userId);
	}
}

module.exports = AiQaController;

