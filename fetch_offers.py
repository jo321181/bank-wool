# -*- coding: utf-8 -*-
"""
银行信用卡优惠聚合 - 数据抓取脚本（指令型）

设计说明：
- 银行官网反爬严重、优惠信息分散在子页，直接爬取不稳定。
- 本脚本采用「WebSearch 定向检索 + 结构化整理」方案，保证数据真实、可溯源。
- 实际执行时由调度系统 / 人工触发，对每个 BANK 的关键词做 WebSearch，
  将命中结果按 OFFER_SCHEMA 整理后写入 offers.json。

OFFER_SCHEMA（每条优惠字段）：
  bank           所属银行（与 BANKS 中的 key 对应）
  title          优惠标题（真实、精简）
  content        优惠内容（满减/返现/积分兑换等，含关键数字）
  condition      参与条件 / 门槛（如"消费满X元""新户""指定商户"）
  convenience    方便度 1-5（5最方便：自动到账/无门槛；1最麻烦：抢券/线下指定门店）
  value          划算度 1-5（5最划算：高返现/高价值；1一般）
  source         信息来源 URL（真实可溯源）
  date           抓取/活动日期
  tags           标签列表（如 返现/满减/积分/新户礼）

评分规则（由整理者判断，需基于真实信息）：
  划算度 value：返现>=5%或满减>=50元→5；3-5%或20-50元→4；小额/折扣→3；权益类→2；一般→1
  方便度 convenience：自动参与/笔笔享→5；APP一键领→4；报名后享→3；抢券/限量→2；线下指定门店→1
  排序总分 = value*0.6 + convenience*0.4（划算优先，方便其次）
"""

import json
import os
from datetime import datetime

# 主要银行及检索关键词（覆盖信用卡优惠、积分、返现、满减、新户礼）
BANKS = {
    "中信银行": {
        "keywords": ["中信银行信用卡 优惠活动 满减 2026", "中信银行信用卡 积分兑换 返现", "中信银行 信用卡 最新活动 2026年"],
    },
    "招商银行": {
        "keywords": ["招商银行信用卡 优惠活动 2026", "招商银行 掌上生活 优惠 满减", "招商银行信用卡 积分兑换 周三五折"],
    },
    "工商银行": {
        "keywords": ["工商银行信用卡 优惠活动 2026", "工行 爱购 返现 满减", "工商银行信用卡 积分兑换 爱购全球"],
    },
    "建设银行": {
        "keywords": ["建设银行信用卡 优惠活动 2026", "建行 龙支付 优惠 满减", "建设银行信用卡 积分兑换 活动"],
    },
    "交通银行": {
        "keywords": ["交通银行信用卡 优惠活动 2026", "交行 最红星期五 返现 满减", "交通银行 信用卡 周周刷 优惠"],
    },
    "平安银行": {
        "keywords": ["平安银行信用卡 优惠活动 2026", "平安 口袋银行 优惠 满减", "平安银行信用卡 积分兑换 返现"],
    },
    "农业银行": {
        "keywords": ["农业银行信用卡 优惠活动 2026", "农行 信用卡 返现 满减 优惠", "农业银行 信用卡 积分兑换 活动"],
    },
    "中国银行": {
        "keywords": ["中国银行信用卡 优惠活动 2026", "中行 信用卡 返现 满减 优惠", "中国银行 信用卡 积分兑换 活动"],
    },
    "广发银行": {
        "keywords": ["广发银行信用卡 优惠活动 2026", "广发 信用卡 返现 满减 优惠", "广发银行 信用卡 积分兑换 活动"],
    },
    "浦发银行": {
        "keywords": ["浦发银行信用卡 优惠活动 2026", "浦发 信用卡 返现 满减 优惠", "浦发银行 信用卡 积分兑换 活动"],
    },
}

OFFER_SCHEMA = ["bank", "title", "content", "condition", "convenience", "value", "source", "date", "tags"]


def score_offer(o: dict) -> float:
    """排序总分：划算优先，方便其次。"""
    v = float(o.get("value", 1))
    c = float(o.get("convenience", 1))
    return round(v * 0.6 + c * 0.4, 2)


def build_output(offers: list) -> dict:
    """汇总成最终结构，按总分排序。"""
    for o in offers:
        o["score"] = score_offer(o)
    offers_sorted = sorted(offers, key=lambda x: x["score"], reverse=True)
    return {
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "bank_count": len(BANKS),
        "offer_count": len(offers_sorted),
        "offers": offers_sorted,
    }


def write_json(data: dict, path: str = "offers.json"):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return path


if __name__ == "__main__":
    out = build_output([])
    p = write_json(out)
    print(f"骨架已写入 {p}，等待真实检索数据填充。")
    print(f"已配置银行：{', '.join(BANKS.keys())}")
