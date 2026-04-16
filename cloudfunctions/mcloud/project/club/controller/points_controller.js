/**
 * Notes: 积分管理控制器
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-10 19:20:00 
 */

const BaseProjectController = require('./base_project_controller.js');
const PointsService = require('../service/points_service.js');

class PointsController extends BaseProjectController {

	/**
	 * 获取当前用户的积分
	 */
	async getUserPoints() {
		let service = new PointsService();
		let result = await service.getUserPoints(this._userId);

		return result;
	}

	/**
	 * 获取用户积分历史
	 */
	async getUserPointsHistory() {
		// 数据校验
		let rules = {
			page: 'int|default=1|min:1',
			size: 'int|default=10|min:1|max:50'
		};

		let input = this.validateData(rules);

		let service = new PointsService();
		let result = await service.getUserPointsHistory(this._userId, input.page, input.size);

		return result;
	}

	/**
	 * 获取用户积分统计信息
	 */
	async getUserPointsStats() {
		let service = new PointsService();
		let result = await service.getUserPoints(this._userId);

		return result;
	}

	/**
	 * 获取积分排行榜
	 */
	async getPointsRank() {
		// 数据校验
		let rules = {
			page: 'int|default=1|min:1',
			size: 'int|default=30|min:1|max:100'
		};

		let input = this.validateData(rules);

		let service = new PointsService();
		let result = await service.getPointsRank(input.page, input.size);

		return result;
	}

	/**
	 * 获取用户排名
	 */
	async getUserRank() {
		let service = new PointsService();
		let result = await service.getUserRank(this._userId);

		return result;
	}
}

module.exports = PointsController;

