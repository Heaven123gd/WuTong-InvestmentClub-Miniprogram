/**
 * Notes: 管理员AI问答控制器
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-12
 */

const BaseProjectAdminController = require('./base_project_admin_controller.js');
const AdminAiQaService = require('../../service/admin/admin_ai_qa_service.js');

class AdminAiQaController extends BaseProjectAdminController {

	/**
	 * 获取问答列表（管理员）
	 */
	async getAdminQaList() {
		await this.isAdmin();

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

		let service = new AdminAiQaService();
		let result = await service.getAdminQaList(input);

		// 数据格式化
		let list = result.list;
		for (let k = 0; k < list.length; k++) {
			list[k].AI_QA_ADD_TIME = this.fmtTimestamp(list[k].AI_QA_ADD_TIME, 'yyyy-MM-dd hh:mm');
			
			// 状态描述
			switch (list[k].AI_QA_STATUS) {
				case 0:
					list[k].statusDesc = '已删除';
					break;
				case 1:
					list[k].statusDesc = '正常';
					break;
				case 2:
					list[k].statusDesc = '已屏蔽';
					break;
				default:
					list[k].statusDesc = '未知';
			}
		}

		return result;
	}

	/**
	 * 获取问答详情（管理员）
	 */
	async getAdminQaDetail() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			id: 'must|id'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AdminAiQaService();
		let qa = await service.getAdminQaDetail(input.id);

		// 格式化时间
		qa.AI_QA_ADD_TIME = this.fmtTimestamp(qa.AI_QA_ADD_TIME, 'yyyy-MM-dd hh:mm:ss');
		qa.AI_QA_EDIT_TIME = this.fmtTimestamp(qa.AI_QA_EDIT_TIME, 'yyyy-MM-dd hh:mm:ss');

		return qa;
	}

	/**
	 * 删除问答记录（管理员）
	 */
	async delQa() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			id: 'must|id'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AdminAiQaService();
		return await service.delQa(input.id);
	}

	/**
	 * 修改问答状态（管理员）
	 */
	async statusQa() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			id: 'must|id',
			status: 'must|int|in:0,1,2'
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AdminAiQaService();
		return await service.statusQa(input.id, input.status);
	}

	/**
	 * 获取统计数据
	 */
	async getStatData() {
		await this.isAdmin();

		let service = new AdminAiQaService();
		return await service.getStatData();
	}

	/**
	 * 获取热门问题TOP10
	 */
	async getHotQuestions() {
		await this.isAdmin();

		let service = new AdminAiQaService();
		return await service.getHotQuestions();
	}

	/**
	 * 获取每日问答趋势
	 */
	async getDailyTrend() {
		await this.isAdmin();

		let service = new AdminAiQaService();
		return await service.getDailyTrend();
	}
}

module.exports = AdminAiQaController;

