import axios from 'axios';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '仅支持 POST 请求' });
  }

  const { symptoms } = req.body;
  if (!symptoms || typeof symptoms !== 'string' || symptoms.trim() === '') {
    return res.status(400).json({ error: '请提供有效的症状描述' });
  }

  try {
    const response = await axios.post(
      'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
      {
        model: 'qwen-plus',
        input: {
          messages: [
            {
              role: 'user',
              content: `你是一位资深中医专家，请根据以下症状提供专业、安全、实用的中医调理建议（包括饮食、作息、穴位按摩等），避免西医术语，语言通俗易懂。症状：${symptoms.trim()}`
            }
          ]
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.DASHSCOPE_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    const advice = response.data.output.choices?.[0]?.message?.content;
    if (!advice) {
      throw new Error('AI 返回内容为空');
    }

    res.status(200).json({ advice: advice.trim() });
  } catch (error) {
    console.error('AI 调用失败:', error.response?.data || error.message);
    const msg = error.response?.status === 401 
      ? 'API 密钥无效，请检查 DASHSCOPE_API_KEY'
      : 'AI 服务暂时不可用，请稍后再试';
    res.status(500).json({ error: msg });
  }
}
