"""运行 python tools/build.py，生成可离线打开的 dist/index.html。仅用标准库。"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'dist' / 'index.html'


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def bundle():
    # 仅打包公开页面实际使用的四个文件，不遍历其他资料。
    data = {f'data/{name}.json': json.loads(read(f'data/{name}.json'))
            for name in ('bookstores', 'quotes', 'spine', 'streets')}
    stores = {shop['i']: shop for shop in data['data/bookstores.json']['data']}
    for quote in data['data/quotes.json']:
        if not 0 <= quote['visit'] < len(stores[quote['storeId']]['v']):
            raise ValueError(f'引文关联失效 {quote}')
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    result = ['(async () => {', '"use strict";', 'const embedded = ' + raw + ';']
    # 本项目使用具名导出，先初始化投影、状态和底图，再绑定界面与事件。
    modules = ['projection', 'state', 'layers', 'gallery', 'book', 'viewport',
               'location', 'renderer', 'interaction', 'favorites', 'quotes',
               'catalog', 'export', 'main']
    for name in modules:
        js = read(f'js/{name}.js')
        js = re.sub(r'^import (?:\{[^}]+\} from )?"[^"]+";', '', js, flags=re.M)
        js = re.sub(r'^export \{[^}]+\};', '', js, flags=re.M)
        if name == 'state':
            js, count = re.subn(r'async function read\(path\) \{.*?\n\}',
                                'async function read(path) { return embedded[path]; }',
                                js, flags=re.S)
            if count != 1:
                raise ValueError('数据加载函数发生变化，请同步打包脚本')
        result.append(js)
    result.append('})().catch(err => {console.error(err);document.getElementById("loading").textContent="地图加载失败";});')
    return '\n'.join(result)


def build():
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/?>',
                  lambda match: '<style>\n' + read(match[1]) + '\n</style>', read('index.html'))
    tag = '<script type="module" src="js/main.js"></script>'
    if tag not in html:
        raise ValueError('未找到地图入口')
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(html.replace(tag, '<script>' + bundle() + '</script>'), encoding='utf-8')
    print(OUTPUT)


if __name__ == '__main__':
    build()
