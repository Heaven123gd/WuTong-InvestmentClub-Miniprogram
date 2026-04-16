/**
 * Notes: AI会话数据模型
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-13
 */

const BaseProjectModel = require('./base_project_model.js');

class AiConversationModel extends BaseProjectModel {

}

// 集合名
AiConversationModel.CL = BaseProjectModel.C('ai_conversation');

// 字段定义
AiConversationModel.DB_STRUCTURE = {
	_pid: 'string|true',
	CONVERSATION_ID: 'string|true',
	CONVERSATION_COZE_ID: 'string|true|comment=Coze API返回的conversation_id',
	CONVERSATION_USER_ID: 'string|true|comment=用户ID',
	CONVERSATION_USER_NAME: 'string|false|comment=用户名称',
	CONVERSATION_TITLE: 'string|true|default=新对话|comment=会话标题',
	CONVERSATION_STATUS: 'int|true|default=1|comment=状态 0=已删除 1=正常 2=已归档',
	CONVERSATION_MESSAGE_COUNT: 'int|true|default=0|comment=消息数量',
	
	CONVERSATION_ADD_TIME: 'int|true',
	CONVERSATION_EDIT_TIME: 'int|true',
	CONVERSATION_ADD_IP: 'string|false',
	CONVERSATION_EDIT_IP: 'string|false',
};

// 字段默认值
AiConversationModel.FIELD_PREFIX = 'CONVERSATION_';

// 状态定义
AiConversationModel.STATUS = {
	DEL: 0,    // 已删除
	COMM: 1,   // 正常
	ARCHIVE: 2 // 已归档
};

module.exports = AiConversationModel;

