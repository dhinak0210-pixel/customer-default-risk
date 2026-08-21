import json
import os

def filter_top_20():
    parsed_70_path = '/home/dhina/hackthon/data/problems_70_parsed.json'
    with open(parsed_70_path, 'r') as f:
        all_problems = json.load(f)

    top_20_original_ids = [1, 3, 4, 6, 7, 9, 10, 13, 15, 18, 19, 22, 23, 24, 25, 27, 28, 39, 47, 50]

    filtered = [p for p in all_problems if int(p['id'].replace('ps_', '')) in top_20_original_ids]

    # Re-index to ps_1 through ps_20 with clean titles
    top_20_problems = []
    for idx, p in enumerate(filtered, 1):
        clean_item = dict(p)
        clean_item['id'] = f"ps_{idx}"
        # Update title prefix to PS-01 through PS-20
        title_body = p['title'].split(': ', 1)[1] if ': ' in p['title'] else p['title']
        clean_item['title'] = f"PS-{idx:02d}: {title_body}"
        top_20_problems.append(clean_item)

    out_path = '/home/dhina/hackthon/data/problems_20_parsed.json'
    with open(out_path, 'w') as f:
        json.dump(top_20_problems, f, indent=2)

    print(f"Successfully shortlisted {len(top_20_problems)} problem statements into {out_path}")
    for item in top_20_problems:
        print(f"  [{item['id'].upper()}] {item['title']} ({item['category']}) - {item['difficulty']}")

if __name__ == '__main__':
    filter_top_20()
