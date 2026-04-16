/**
 * Notes: AI消息数据模型
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-13
 */

const BaseProjectModel = require('./base_project_model.js');

class AiMessageModel extends BaseProjectModel {

}

// 集合名
AiMessageModel.CL = BaseProjectModel.C('ai_message');

// 字段定义
AiMessageModel.DB_STRUCTURE = {
	_pid: 'string|true',
	MESSAGE_ID: 'string|true',
	MESSAGE_CONVERSATION_ID: 'string|true|comment=所属会话ID',
	MESSAGE_USER_ID: 'string|true|comment=用户ID',
	MESSAGE_USER_NAME: 'string|false|comment=用户名称',
	MESSAGE_ROLE: 'string|true|comment=消息角色 user=用户 assistant=AI',
	MESSAGE_CONTENT: 'string|true|comment=消息内容',
	MESSAGE_TOKENS: 'int|true|default=0|comment=消耗的token数量',
	MESSAGE_STATUS: 'int|true|default=1|comment=状态 0=已删除 1=正常',
	
	MESSAGE_ADD_TIME: 'int|true',
	MESSAGE_EDIT_TIME: 'int|true',
	MESSAGE_ADD_IP: 'string|false',
	MESSAGE_EDIT_IP: 'string|false',
};

// 字段默认值
AiMessageModel.FIELD_PREFIX = 'MESSAGE_';

// 状态定义
AiMessageModel.STATUS = {
	DEL: 0,   // 已删除
	COMM: 1   // 正常
};

// 角色定义
AiMessageModel.ROLE = {
	USER: 'user',
	ASSISTANT: 'assistant'
};

module.exports = AiMessageModel;

