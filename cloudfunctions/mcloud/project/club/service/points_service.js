/**
 * Notes: 积分管理服务
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-10 19:20:00 
 */

const BaseProjectService = require('./base_project_service.js');
const UserModel = require('../model/user_model.js');
const PointsHistoryModel = require('../model/points_history_model.js');
const timeUtil = require('../../../framework/utils/time_util.js');
const dataUtil = require('../../../framework/utils/data_util.js');

class PointsService extends BaseProjectService {

	/**
	 * 增加用户积分
	 * @param {string} userId - 用户ID (openid)
	 * @param {number} points - 增加的积分数
	 * @param {string} activityId - 关联的活动ID（可选）
	 * @param {string} activityJoinId - 关联的报名ID（可选）
	 * @param {string} reason - 变动原因
	 * @param {number} type - 类型（0=签到获得，1=其他）
	 * @returns {Promise<Object>} 返回更新后的用户积分信息
	 */
	async addUserPoints(userId, points, activityId = '', activityJoinId = '', reason = '', type = 0) {
		console.log('addUserPoints - userId:', userId, 'points:', points, 'reason:', reason);

		if (!userId) {
			this.AppError('用户ID不能为空');
		}

		if (points <= 0) {
			this.AppError('积分数必须大于0');
		}

		// 获取用户当前积分
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		if (!user) {
			this.AppError('用户不存在');
		}

		let historyUserId = user.USER_ID || user.USER_MINI_OPENID;

		// 计算新的积分
		let currentPoints = user.USER_POINTS || 0;
		let newPoints = currentPoints + points;
		let totalPoints = (user.USER_POINTS_TOTAL || 0) + points;

		// 更新用户积分
		let userWhere = user.USER_ID ? { USER_ID: user.USER_ID } : { USER_MINI_OPENID: userId };
		await UserModel.edit(userWhere, {
			USER_POINTS: newPoints,
			USER_POINTS_TOTAL: totalPoints,
			USER_EDIT_TIME: timeUtil.time()
		});

		// 记录积分变动历史
		let historyId = dataUtil.makeID();
		let historyData = {
			_pid: this.getProjectId(),
			POINTS_HISTORY_ID: historyId,
			POINTS_HISTORY_USER_ID: historyUserId,
			POINTS_HISTORY_POINTS: points,
			POINTS_HISTORY_TYPE: type,
			POINTS_HISTORY_ACTIVITY_ID: activityId,
			POINTS_HISTORY_ACTIVITY_JOIN_ID: activityJoinId,
			POINTS_HISTORY_REASON: reason,
			POINTS_HISTORY_ADD_TIME: timeUtil.time(),
			POINTS_HISTORY_ADD_IP: this.getClientIP()
		};

		await PointsHistoryModel.insert(historyData);

		console.log('addUserPoints - 积分已增加，新积分:', newPoints);

		return {
			userId,
			points: newPoints,
			totalPoints,
			historyId
		};
	}

	/**
	 * 获取用户当前积分
	 * @param {string} userId - 用户ID (openid)
	 * @returns {Promise<number>} 用户当前积分
	 */
	async getUserPoints(userId) {
		if (!userId) {
			this.AppError('用户ID不能为空');
		}

		let user = await UserModel.getOne({ USER_MINI_OPENID: userId }, 'USER_POINTS,USER_POINTS_TOTAL');
		if (!user) {
			this.AppError('用户不存在');
		}

		return {
			points: user.USER_POINTS || 0,
			totalPoints: user.USER_POINTS_TOTAL || 0
		};
	}

	/**
	 * 获取用户积分历史
	 * @param {string} userId - 用户ID (openid)
	 * @param {number} page - 页码
	 * @param {number} size - 每页数量
	 * @returns {Promise<Object>} 积分历史列表
	 */
	async getUserPointsHistory(userId, page = 1, size = 10) {
		if (!userId) {
			this.AppError('用户ID不能为空');
		}

		// 先获取用户的 USER_ID
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId }, 'USER_ID,USER_MINI_OPENID');
		if (!user) {
			this.AppError('用户不存在');
		}

		let ids = [];
		if (user.USER_ID) ids.push(user.USER_ID);
		if (user.USER_MINI_OPENID) ids.push(user.USER_MINI_OPENID);
		let where = {
			POINTS_HISTORY_USER_ID: ['in', ids],
			_pid: this.getProjectId()
		};

		let orderBy = {
			'POINTS_HISTORY_ADD_TIME': 'desc'
		};

		let fields = 'POINTS_HISTORY_POINTS,POINTS_HISTORY_TYPE,POINTS_HISTORY_REASON,POINTS_HISTORY_ADD_TIME,POINTS_HISTORY_ACTIVITY_ID';

		return await PointsHistoryModel.getList(where, fields, orderBy, page, size, true);
	}

	/**
	 * 获取积分排行榜
	 * @param {number} page - 页码
	 * @param {number} size - 每页数量
	 * @returns {Promise<Object>} 排行榜列表
	 */
	async getPointsRank(page = 1, size = 30) {
		console.log('getPointsRank - page:', page, 'size:', size);

		let where = {
			_pid: this.getProjectId(),
			USER_POINTS: { $gt: 0 }  // 只查询有积分的用户
		};

		let orderBy = {
			'USER_POINTS': 'desc'  // 按积分降序排列
		};

		let fields = 'USER_ID,USER_NAME,USER_PIC,USER_POINTS';

		return await UserModel.getList(where, fields, orderBy, page, size, true);
	}

	/**
	 * 获取用户排名
	 * @param {string} userId - 用户ID (openid)
	 * @returns {Promise<Object>} 用户排名信息
	 */
	async getUserRank(userId) {
		console.log('getUserRank - userId:', userId);

		if (!userId) {
			this.AppError('用户ID不能为空');
		}

		// 获取用户信息
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId }, 'USER_ID,USER_NAME,USER_PIC,USER_POINTS');
		if (!user) {
			this.AppError('用户不存在');
		}

		// 统计积分高于当前用户的用户数量
		let where = {
			_pid: this.getProjectId(),
			USER_POINTS: { $gt: user.USER_POINTS || 0 }
		};

		let count = await UserModel.count(where);
		let rank = count + 1;  // 排名 = 高于该用户的人数 + 1

		console.log('getUserRank - 用户排名:', rank);

		return {
			user: {
				USER_ID: user.USER_ID,
				USER_NAME: user.USER_NAME,
				USER_PIC: user.USER_PIC,
				USER_POINTS: user.USER_POINTS || 0
			},
			rank: rank
		};
	}

	/**
	 * 减少用户积分（可选功能）
	 * @param {string} userId - 用户ID (openid)
	 * @param {number} points - 减少的积分数
	 * @param {string} reason - 变动原因
	 * @returns {Promise<Object>} 返回更新后的用户积分信息
	 */
	async deductUserPoints(userId, points, reason = '') {
		console.log('deductUserPoints - userId:', userId, 'points:', points, 'reason:', reason);

		if (!userId) {
			this.AppError('用户ID不能为空');
		}

		if (points <= 0) {
			this.AppError('积分数必须大于0');
		}

		// 获取用户当前积分
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		if (!user) {
			this.AppError('用户不存在');
		}

		let historyUserId = user.USER_ID || user.USER_MINI_OPENID;

		// 计算新的积分
		let currentPoints = user.USER_POINTS || 0;
		if (currentPoints < points) {
			this.AppError('用户积分不足');
		}

		let newPoints = currentPoints - points;

		// 更新用户积分
		let userWhere = user.USER_ID ? { USER_ID: user.USER_ID } : { USER_MINI_OPENID: userId };
		await UserModel.edit(userWhere, {
			USER_POINTS: newPoints,
			USER_EDIT_TIME: timeUtil.time()
		});

		// 记录积分变动历史（负数表示扣除）
		let historyId = dataUtil.makeID();
		let historyData = {
			_pid: this.getProjectId(),
			POINTS_HISTORY_ID: historyId,
			POINTS_HISTORY_USER_ID: historyUserId,
			POINTS_HISTORY_POINTS: -points,
			POINTS_HISTORY_TYPE: 1,
			POINTS_HISTORY_REASON: reason,
			POINTS_HISTORY_ADD_TIME: timeUtil.time(),
			POINTS_HISTORY_ADD_IP: this.getClientIP()
		};

		await PointsHistoryModel.insert(historyData);

		console.log('deductUserPoints - 积分已扣除，新积分:', newPoints);

		return {
			userId,
			points: newPoints
		};
	}
}

module.exports = PointsService;
