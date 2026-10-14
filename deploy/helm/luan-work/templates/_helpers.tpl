{{/* 通用命名与标签，与 Helm 官方 chart 约定保持一致。 */}}
{{- define "luan-work.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "luan-work.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- $name := default .Chart.Name .Values.nameOverride -}}
{{- if contains $name .Release.Name -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}
{{- end -}}

{{- define "luan-work.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "luan-work.labels" -}}
helm.sh/chart: {{ include "luan-work.chart" . }}
{{ include "luan-work.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/part-of: luan-work
{{- end -}}

{{- define "luan-work.selectorLabels" -}}
app.kubernetes.io/name: {{ include "luan-work.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/* 服务器凭据的 Secret 名：显式指定已有 Secret 时优先，否则用安装时生成的那个。 */}}
{{- define "luan-work.secretName" -}}
{{- if .Values.existingSecret -}}
{{- .Values.existingSecret -}}
{{- else -}}
{{- printf "%s-credential" (include "luan-work.fullname" .) -}}
{{- end -}}
{{- end -}}

{{- define "luan-work.tlsSecretName" -}}
{{- printf "%s-tls" (include "luan-work.fullname" .) -}}
{{- end -}}
