/**
 * Notes: 积分历史实体
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-10 19:20:00 
 */


const BaseProjectModel = require('./base_project_model.js');

class PointsHistoryModel extends BaseProjectModel {

}

// 集合名
PointsHistoryModel.CL = BaseProjectModel.C('points_history');

PointsHistoryModel.DB_STRUCTURE = {
	_pid: 'string|true',
	POINTS_HISTORY_ID: 'string|true',
	POINTS_HISTORY_USER_ID: 'string|true|comment=用户ID',
	POINTS_HISTORY_POINTS: 'int|true|comment=变动积分数',
	POINTS_HISTORY_TYPE: 'int|true|default=0|comment=类型 0=签到获得,1=其他',
	POINTS_HISTORY_ACTIVITY_ID: 'string|false|comment=关联活动ID',
	POINTS_HISTORY_ACTIVITY_JOIN_ID: 'string|false|comment=关联报名ID',
	POINTS_HISTORY_REASON: 'string|false|comment=变动原因',
	POINTS_HISTORY_ADD_TIME: 'int|true',
	POINTS_HISTORY_ADD_IP: 'string|false',
};

// 字段前缀
PointsHistoryModel.FIELD_PREFIX = "POINTS_HISTORY_";

/**
 * 类型 0=签到获得,1=其他
 */
PointsHistoryModel.TYPE = {
	CHECKIN: 0,
	OTHER: 1
};

PointsHistoryModel.TYPE_DESC = {
	CHECKIN: '签到获得',
	OTHER: '其他'
};


module.exports = PointsHistoryModel;

