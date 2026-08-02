# -*- coding: utf-8 -*-
"""
会员激活码生成器
用法： python3 gen_codes.py 10
生成 10 个激活码，打印出来发给闲鱼买家。
激活码格式：BW-XXXX-XXXX（末尾4位为校验段，伪造无效）。
"""
import sys
import hashlib

BW_SECRET = "bank-wool-9d9-prod-2026"

def bw_hash(s):
    h = 5381
    s = s + BW_SECRET
    for c in s:
        h = ((h << 5) + h + ord(c)) & 0xffffffff
    return format(h, "08x")

def gen_code(seed):
    body = hashlib.md5((seed + BW_SECRET).encode()).hexdigest()[:8]
    check = bw_hash(body)[:4]
    return f"BW-{body[:4].upper()}-{body[4:8].upper()}{check.upper()}"

if __name__ == "__main__":
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    import time
    for i in range(n):
        seed = f"{int(time.time()*1000)}-{i}-{i*i}"
        print(gen_code(seed))
