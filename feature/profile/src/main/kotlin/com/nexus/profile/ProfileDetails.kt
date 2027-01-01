package com.nexus.profile

import com.nexus.profile.R
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.filled.RocketLaunch
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material.icons.filled.Work
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import com.nexus.designsystem.component.MomentumChart
import com.nexus.designsystem.component.NexusCard
import com.nexus.designsystem.component.SectionHeader
import com.nexus.designsystem.component.hairline
import com.nexus.designsystem.component.instrumentGrid
import com.nexus.designsystem.component.sheen
import com.nexus.designsystem.theme.NexusColors
import com.nexus.designsystem.theme.NexusGradients
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.domain.model.Achievement
import com.nexus.domain.model.AchievementType
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun ProfileIdentity(
    displayName: String,
    avatarInitial: String,
    uiState: ProfileUiState,
) {
    val shape = NexusShapes.lg
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(brush = Brush.linearGradient(NexusGradients.PrimaryDeep), shape = shape)
            .instrumentGrid(spacingDp = 30f, alpha = 0.055f, color = NexusColors.SignalInk)
            .hairline(color = NexusColors.SignalInk.copy(alpha = 0.18f), cornerRadiusDp = 18f)
            .sheen(alpha = 0.06f)
            .padding(horizontal = 20.dp, vertical = 20.dp),
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(66.dp)
                        .clip(CircleShape)
                        .background(NexusColors.SignalInk.copy(alpha = 0.10f))
                        .hairline(color = NexusColors.SignalInk.copy(alpha = 0.26f), cornerRadiusDp = 33f),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = avatarInitial,
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        color = NexusColors.SignalInk,
                    )
                }
                Spacer(modifier = Modifier.width(16.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = displayName,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = NexusColors.SignalInk,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (uiState.university.isNotBlank()) {
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = uiState.university,
                            style = MaterialTheme.typography.bodySmall,
                            color = NexusColors.SignalInk.copy(alpha = 0.86f),
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(18.dp))
            HorizontalDivider(thickness = 1.dp, color = NexusColors.SignalInk.copy(alpha = 0.16f))
            Spacer(modifier = Modifier.height(14.dp))

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                IdentitySpec(Icons.Default.School, stringResource(R.string.profile_year, uiState.year))
                IdentitySpec(Icons.Default.Star, stringResource(R.string.profile_level, uiState.level))
                IdentitySpec(Icons.Default.Code, stringResource(R.string.profile_xp, uiState.totalXP))
                uiState.githubUsername?.let { IdentitySpec(Icons.Default.AccountCircle, "@$it") }
                uiState.linkedinUrl?.let { IdentitySpec(Icons.Default.Link, stringResource(R.string.profile_linkedin_chip)) }
            }
        }
    }
}

@Composable
private fun IdentitySpec(icon: ImageVector, value: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = NexusColors.SignalInk.copy(alpha = 0.62f),
            modifier = Modifier.size(13.dp),
        )
        Spacer(modifier = Modifier.width(5.dp))
        Text(
            text = value,
            style = NexusTypography.TelemetryMicro,
            color = NexusColors.SignalInk.copy(alpha = 0.92f),
            maxLines = 1,
        )
    }
}

/**
 * The live numbers behind the handles connected in Settings. Cards appear
 * as their data lands; a platform that fails stays quiet — never a fake
 * zero. Codeforces gets the rating trend as a MomentumChart line.
 */
@Composable
internal fun ConnectedPlatformsSection(stats: PlatformStatsUiState) {
    if (!stats.hasAny) return

    SectionHeader(title = stringResource(R.string.profile_connections_title))
    Spacer(modifier = Modifier.height(12.dp))

    NexusCard(modifier = Modifier.fillMaxWidth()) {
        stats.github?.let {
            PlatformRow(
                platform = stringResource(R.string.profile_platform_github),
                handle = it.handle,
                primary = stringResource(
                    R.string.profile_github_stats,
                    it.publicRepos,
                    it.totalStars,
                    it.followers,
                ),
                secondary = stringResource(
                    R.string.profile_github_activity,
                    it.recentCommits,
                    it.streakDays,
                ),
            )
        }
        stats.leetcode?.let {
            PlatformRow(
                platform = stringResource(R.string.profile_platform_leetcode),
                handle = it.handle,
                primary = stringResource(
                    R.string.profile_leetcode_stats,
                    it.totalSolved,
                    it.easySolved,
                    it.mediumSolved,
                    it.hardSolved,
                ),
                secondary = if (it.ranking > 0) {
                    stringResource(R.string.profile_leetcode_rank, it.ranking)
                } else {
                    null
                },
            )
        }
        stats.codeforces?.let { cf ->
            PlatformRow(
                platform = stringResource(R.string.profile_platform_codeforces),
                handle = cf.handle,
                primary = stringResource(
                    R.string.profile_codeforces_stats,
                    cf.rating ?: 0,
                    cf.maxRating ?: 0,
                    cf.rank ?: "—",
                ),
                secondary = cf.lastDelta?.let { delta ->
                    stringResource(R.string.profile_codeforces_delta, delta)
                },
            )
            if (cf.trend.size >= 2) {
                MomentumChart(
                    values = cf.trend,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp)
                        .height(52.dp),
                )
                Text(
                    text = stringResource(R.string.profile_codeforces_trend_caption, cf.contestsCounted),
                    style = NexusTypography.TelemetryMicro,
                    color = NexusColors.SignalInk.copy(alpha = 0.55f),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = 16.dp, end = 16.dp, bottom = 14.dp),
                )
            }
        }
    }
    Spacer(modifier = Modifier.height(18.dp))
}

@Composable
private fun PlatformRow(
    platform: String,
    handle: String,
    primary: String,
    secondary: String?,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = platform,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold,
            )
            Spacer(modifier = Modifier.weight(1f))
            Text(
                text = "@$handle",
                style = NexusTypography.TelemetryMicro,
                color = NexusColors.SignalInk.copy(alpha = 0.62f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = primary,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        secondary?.let {
            Text(
                text = it,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

internal data class ToolkitEntry(
    val icon: ImageVector,
    val title: String,
    val subtitle: String,
    val onClick: () -> Unit,
)

@Composable
internal fun ToolkitRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(20.dp),
        )
        Spacer(modifier = Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
            Text(
                subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Icon(
            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
            modifier = Modifier.size(18.dp),
        )
    }
}

@Composable
internal fun AchievementPreviewRow(
    achievement: Achievement,
    modifier: Modifier = Modifier,
) {
    val unlocked = achievement.isUnlocked
    val accent = if (unlocked) {
        MaterialTheme.colorScheme.primary
    } else {
        MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.55f)
    }
    val progress = if (achievement.maxProgress > 0f) {
        (achievement.progress / achievement.maxProgress).coerceIn(0f, 1f)
    } else {
        0f
    }

    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = achievementIcon(achievement.type),
            contentDescription = null,
            tint = accent,
            modifier = Modifier.size(18.dp),
        )
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = achievement.title,
                style = MaterialTheme.typography.bodyMedium,
                color = if (unlocked) {
                    MaterialTheme.colorScheme.onSurface
                } else {
                    MaterialTheme.colorScheme.onSurfaceVariant
                },
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(Modifier.height(6.dp))
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(2.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(if (unlocked) 1f else progress)
                        .fillMaxHeight()
                        .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.8f)),
                )
            }
        }
        Spacer(Modifier.width(12.dp))
        if (unlocked) {
            Icon(
                imageVector = Icons.Default.Check,
                contentDescription = stringResource(R.string.profile_achievement_unlocked),
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(16.dp),
            )
        } else {
            Text(
                text = "${(progress * 100).toInt()}%",
                style = NexusTypography.TelemetryMicro,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
            )
        }
    }
}

private fun achievementIcon(type: AchievementType): ImageVector = when (type) {
    AchievementType.FIRST_INTERNSHIP -> Icons.Default.Work
    AchievementType.FIRST_CERTIFICATION -> Icons.Default.WorkspacePremium
    AchievementType.STREAK_7 -> Icons.Default.LocalFireDepartment
    AchievementType.STREAK_30 -> Icons.Default.RocketLaunch
    AchievementType.TEN_APPLICATIONS -> Icons.Default.Send
    AchievementType.FIVE_CERTS -> Icons.Default.MilitaryTech
    AchievementType.MASTER_CODER -> Icons.Default.EmojiEvents
    AchievementType.NETWORKER -> Icons.Default.Handshake
    AchievementType.EARLY_BIRD -> Icons.Default.WbSunny
    AchievementType.NIGHT_OWL -> Icons.Default.DarkMode
}

@Composable
fun SkillRadarChart(skills: List<Pair<String, Float>>, modifier: Modifier = Modifier) {
    val description = stringResource(
        R.string.profile_skills_radar_description,
        skills.map { (name, value) ->
            stringResource(R.string.profile_skill_percent, name, (value * 100).roundToInt())
        }.joinToString(", "),
    )
    val gridColor = MaterialTheme.colorScheme.outlineVariant
    val signalColor = MaterialTheme.colorScheme.primary
    val labelStyle = NexusTypography.TelemetryMicro.copy(
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    val dotCore = MaterialTheme.colorScheme.surfaceContainerLow
    val measurer = rememberTextMeasurer()

    Canvas(modifier = modifier.semantics { contentDescription = description }) {
        if (skills.size < 3) return@Canvas
        val center = Offset(size.width / 2, size.height / 2)
        val radius = size.minDimension / 2 * 0.56f
        val angleStep = 360f / skills.size
        val labelGap = 16.dp.toPx()
        val maxLabelWidth = (size.width * 0.34f).toInt().coerceAtLeast(1)

        for (level in 1..4) {
            val levelRadius = radius * level / 4
            val path = Path()
            skills.forEachIndexed { index, _ ->
                val rad = Math.toRadians((angleStep * index - 90).toDouble())
                val x = center.x + levelRadius * cos(rad).toFloat()
                val y = center.y + levelRadius * sin(rad).toFloat()
                if (index == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            path.close()
            drawPath(
                path = path,
                color = gridColor.copy(alpha = if (level == 4) 0.8f else 0.4f),
                style = Stroke(1.dp.toPx()),
            )
        }

        skills.forEachIndexed { index, _ ->
            val rad = Math.toRadians((angleStep * index - 90).toDouble())
            drawLine(
                color = gridColor.copy(alpha = 0.28f),
                start = center,
                end = Offset(
                    center.x + radius * cos(rad).toFloat(),
                    center.y + radius * sin(rad).toFloat(),
                ),
                strokeWidth = 1.dp.toPx(),
            )
        }

        val dataPath = Path()
        skills.forEachIndexed { index, (_, value) ->
            val rad = Math.toRadians((angleStep * index - 90).toDouble())
            val x = center.x + radius * value * cos(rad).toFloat()
            val y = center.y + radius * value * sin(rad).toFloat()
            if (index == 0) dataPath.moveTo(x, y) else dataPath.lineTo(x, y)
        }
        dataPath.close()

        drawPath(
            path = dataPath,
            brush = Brush.verticalGradient(
                listOf(
                    signalColor.copy(alpha = 0.28f),
                    signalColor.copy(alpha = 0.03f),
                ),
            ),
        )
        drawPath(dataPath, color = signalColor, style = Stroke(2.dp.toPx()))

        skills.forEachIndexed { index, (_, value) ->
            val rad = Math.toRadians((angleStep * index - 90).toDouble())
            val x = center.x + radius * value * cos(rad).toFloat()
            val y = center.y + radius * value * sin(rad).toFloat()
            drawCircle(color = signalColor, radius = 4.5.dp.toPx(), center = Offset(x, y))
            drawCircle(color = dotCore, radius = 1.8.dp.toPx(), center = Offset(x, y))
        }

        skills.forEachIndexed { index, (name, _) ->
            val rad = Math.toRadians((angleStep * index - 90).toDouble())
            val anchorX = center.x + (radius + labelGap) * cos(rad).toFloat()
            val anchorY = center.y + (radius + labelGap) * sin(rad).toFloat()
            val layout = measurer.measure(
                text = AnnotatedString(name),
                style = labelStyle,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                constraints = Constraints(maxWidth = maxLabelWidth),
            )
            val x = (anchorX - layout.size.width / 2f)
                .coerceIn(0f, (size.width - layout.size.width).coerceAtLeast(0f))
            val y = (anchorY - layout.size.height / 2f)
                .coerceIn(0f, (size.height - layout.size.height).coerceAtLeast(0f))
            drawText(layout, topLeft = Offset(x, y))
        }
    }
}
