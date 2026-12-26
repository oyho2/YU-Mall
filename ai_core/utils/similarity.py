import numpy as np

def cosine_similarity(v1, v2):

    # 리스트 입력도 numpy 벡터로 변환하여 연산 편하게 처리
    v1 = np.array(v1)
    v2 = np.array(v2)

    # 분모(norm1 * norm2) + epsilon(1e-9) → ZeroDivision 방지용
    denom = (np.linalg.norm(v1) * np.linalg.norm(v2)) + 1e-9

    # dot product / (norm1 * norm2)
    return float(np.dot(v1, v2) / denom)
