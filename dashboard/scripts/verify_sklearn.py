"""Эталонные значения для сверки JS-реализаций алгоритмов со sklearn.

Повторяет вычисления ЛР 1-3: Z-нормировка (StandardScaler), иерархический
(complete, k=2 и k=4), k-means (k=2, n_init=50, random_state=0), DBSCAN
(eps=0.85, min_samples=5). Печатает JSON с метками и метриками.
"""

import json
import sys

import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import fcluster, linkage
from sklearn.cluster import DBSCAN, KMeans
from sklearn.metrics import (
    calinski_harabasz_score,
    davies_bouldin_score,
    silhouette_score,
)
from sklearn.preprocessing import StandardScaler

BASE = r"D:\Homework\10th semester\Анализ данных"
CSV = BASE + r"\задача_2_Economics of Cities\Econom_Cities_data.csv"

raw = pd.read_csv(CSV, sep=";", decimal=",", index_col="City")
df = raw.replace(-9999, np.nan).dropna()
X = StandardScaler().fit_transform(df.values)

def relabel(labels):
    mapping, next_id = {}, 1
    out = []
    for l in labels:
        if l == -1:
            out.append(-1)
        else:
            if l not in mapping:
                mapping[l] = next_id
                next_id += 1
            out.append(mapping[l])
    return out

def metrics(X, labels):
    kept = np.array(labels) != -1
    if len(set(np.array(labels)[kept])) < 2:
        return {"silhouette": None, "db": None, "ch": None}
    return {
        "silhouette": round(float(silhouette_score(X[kept], np.array(labels)[kept])), 4),
        "db": round(float(davies_bouldin_score(X[kept], np.array(labels)[kept])), 4),
        "ch": round(float(calinski_harabasz_score(X[kept], np.array(labels)[kept])), 4),
    }

out = {"cities": df.index.tolist(), "n": len(df)}

# Иерархический complete
Z = linkage(X, "complete")
hier2 = relabel(fcluster(Z, 2, "maxclust").tolist())
hier4 = relabel(fcluster(Z, 4, "maxclust").tolist())
out["hier_k2"] = {"labels": hier2, "metrics": metrics(X, hier2)}
out["hier_k4"] = {"labels": hier4, "metrics": metrics(X, hier4)}
out["hier_merge_heights"] = [round(float(h), 4) for h in Z[:, 2]]

# k-means
km = KMeans(2, n_init=50, random_state=0).fit(X)
out["kmeans_k2"] = {"labels": relabel(km.labels_.tolist()), "metrics": metrics(X, km.labels_), "inertia": round(float(km.inertia_), 4)}

# DBSCAN
db = DBSCAN(eps=0.85, min_samples=5).fit(X)
out["dbscan"] = {"labels": relabel(db.labels_.tolist()), "metrics": metrics(X, db.labels_), "noise": int((db.labels_ == -1).sum())}

json.dump(out, sys.stdout, ensure_ascii=False)
