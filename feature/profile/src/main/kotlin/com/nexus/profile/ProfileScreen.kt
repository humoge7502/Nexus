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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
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
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nexus.designsystem.component.AnimatedStatCard
import com.nexus.designsystem.component.MomentumChart
import com.nexus.designsystem.component.NexusCard
import com.nexus.designsystem.component.NexusIconButton
import com.nexus.designsystem.component.SectionHeader
import com.nexus.designsystem.component.SignalField
import com.nexus.designsystem.component.feedback.EditorialErrorState
import com.nexus.designsystem.component.feedback.EditorialSkeletonCard
import com.nexus.designsystem.component.feedback.EditorialSkeletonLine
import com.nexus.designsystem.component.hairline
import com.nexus.designsystem.component.instrumentGrid
import com.nexus.designsystem.component.sheen
import com.nexus.designsystem.component.shimmer
import com.nexus.designsystem.effect.RevealOnLoad
import com.nexus.designsystem.theme.NexusColors
import com.nexus.designsystem.theme.NexusGradients
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusSpacing
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.designsystem.theme.nexus
import com.nexus.domain.model.Achievement
import com.nexus.domain.model.AchievementType
import com.nexus.domain.model.Skill
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

@Composable
fun ProfileScreen(
    onBack: () -> Unit,
    onSettings: () -> Unit,
    onAchievements: () -> Unit = {},
    onLeaderboard: () -> Unit = {},
    onGoPro: () -> Unit = {},
    onApplications: () -> Unit = {},
    onPlacementForecast: () -> Unit = {},
    onCareerMirror: () -> Unit = {},
    onCohort: () -> Unit = {},
    onInterviewLog: () -> Unit = {},
    onPortfolio: () -> Unit = {},
    onSearch: () -> Unit = {},
    onCommunity: () -> Unit = {},
    onTribe: () -> Unit = {},
    showBackArrow: Boolean = true,
    viewModel: ProfileViewModel = androidx.hilt.navigation.compose.hiltViewModel(),
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val displayName = uiState.name.ifBlank { stringResource(R.string.profile_default_name) }
    val avatarInitial = displayName.trim().firstOrNull()?.uppercase() ?: "N"
    val ratedSkills = uiState.skills.filter { it.proficiency > 0 }
    val toolkit = listOf(
        ToolkitEntry(
            Icons.Default.Work,
            stringResource(R.string.profile_tool_applications),
            stringResource(R.string.profile_tool_applications_desc),
            onApplications,
        ),
        ToolkitEntry(
            Icons.Default.School,
            stringResource(R.string.profile_tool_placement_forecast),
            stringResource(R.string.profile_tool_placement_forecast_desc),
            onPlacementForecast,
        ),
        ToolkitEntry(
            Icons.Default.EmojiEvents,
            stringResource(R.string.profile_tool_career_mirror),
            stringResource(R.string.profile_tool_career_mirror_desc),
            onCareerMirror,
        ),
        ToolkitEntry(
            Icons.Default.Code,
            stringResource(R.string.profile_tool_cohort),
            stringResource(R.string.profile_tool_cohort_desc),
            onCohort,
        ),
        ToolkitEntry(
            Icons.Default.Work,
            stringResource(R.string.profile_tool_interview_log),
            stringResource(R.string.profile_tool_interview_log_desc),
            onInterviewLog,
        ),
        ToolkitEntry(
            Icons.Default.WorkspacePremium,
            stringResource(R.string.profile_tool_portfolio),
            stringResource(R.string.profile_tool_portfolio_desc),
            onPortfolio,
        ),
        ToolkitEntry(
            Icons.Default.Settings,
            stringResource(R.string.profile_tool_search),
            stringResource(R.string.profile_tool_search_desc),
            onSearch,
        ),
        ToolkitEntry(
            Icons.Default.School,
            stringResource(R.string.profile_tool_community),
            stringResource(R.string.profile_tool_community_desc),
            onCommunity,
        ),
        ToolkitEntry(
            Icons.Default.EmojiEvents,
            stringResource(R.string.profile_tool_tribe),
            stringResource(R.string.profile_tool_tribe_desc),
            onTribe,
        ),
        ToolkitEntry(
            Icons.Default.Work,
            stringResource(R.string.profile_tool_leaderboard),
            stringResource(R.string.profile_tool_leaderboard_desc),
            onLeaderboard,
        ),
    )

    Box(modifier = Modifier.fillMaxSize()) {
        SignalField(modifier = Modifier.fillMaxSize())

        Column(modifier = Modifier.fillMaxSize()) {
            ProfileHeader(
                showBackArrow = showBackArrow,
                onBack = onBack,
                onGoPro = onGoPro,
                onSettings = onSettings,
            )

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 24.dp),
            ) {
                Spacer(modifier = Modifier.height(4.dp))
                when {
                    uiState.isLoading -> ProfileSkeleton()

                    uiState.error != null -> EditorialErrorState(
                        headline = stringResource(R.string.profile_unable_to_load),
                        reason = stringResource(R.string.profile_error_reason),
                        actionLabel = stringResource(R.string.profile_try_again),
                        onAction = viewModel::retry,
                        secondaryHint = uiState.error?.takeIf { it.isNotBlank() },
                    )

                    else -> ProfileSections(
                        uiState = uiState,
                        ratedSkills = ratedSkills,
                        displayName = displayName,
                        avatarInitial = avatarInitial,
                        viewModel = viewModel,
                        onAchievements = onAchievements,
                    )
                }

                // The toolkit is navigation, not data — a failed profile read
                // must not strand the user on a page with no way forward.
                Spacer(modifier = Modifier.height(18.dp))
                ProfileToolkitSection(toolkit = toolkit)
                Spacer(modifier = Modifier.height(32.dp))
            }
        }
    }
}

@Composable
private fun ProfileSections(
    uiState: ProfileUiState,
    ratedSkills: List<Skill>,
    displayName: String,
    avatarInitial: String,
    viewModel: ProfileViewModel,
    onAchievements: () -> Unit,
) {
    RevealOnLoad {
        ProfileIdentity(
            displayName = displayName,
            avatarInitial = avatarInitial,
            uiState = uiState,
        )
    }
    Spacer(modifier = Modifier.height(18.dp))
    ProfileStats(uiState = uiState)

    val platformStats by viewModel.platformStats.collectAsStateWithLifecycle()
    ConnectedPlatformsSection(stats = platformStats)

    val declaredSkills by viewModel.declaredSkills.collectAsStateWithLifecycle()
    val skillSuggestions by viewModel.skillSuggestions.collectAsStateWithLifecycle()

    ProfileSkillsSection(
        ratedSkills = ratedSkills,
        allSkills = uiState.skills,
        declared = declaredSkills,
        suggestions = skillSuggestions,
        onSaveSkills = viewModel::saveSkills,
    )

    ProfileAchievementsSection(
        achievements = uiState.achievements,
        onAchievements = onAchievements,
    )
}

@Composable
private fun ProfileSkeleton() {
    val loadingLabel = stringResource(R.string.profile_loading)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .semantics { contentDescription = loadingLabel },
        verticalArrangement = Arrangement.spacedBy(NexusSpacing.md),
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(NexusSpacing.md),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                Modifier
                    .size(76.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.onSurface.copy(alpha = 0.07f))
                    .shimmer()
            )
            Column(verticalArrangement = Arrangement.spacedBy(NexusSpacing.xs)) {
                EditorialSkeletonLine(width = 150.dp, height = 18.dp)
                EditorialSkeletonLine(width = 104.dp, height = 12.dp)
            }
        }
        EditorialSkeletonCard(lines = 1)
        EditorialSkeletonCard(lines = 3)
    }
}

@Composable
private fun ProfileHeader(
    showBackArrow: Boolean,
    onBack: () -> Unit,
    onGoPro: () -> Unit,
    onSettings: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = 24.dp, end = 12.dp, top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (showBackArrow) {
            NexusIconButton(
                icon = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(R.string.cd_back),
                onClick = onBack,
                modifier = Modifier.padding(end = 4.dp).size(32.dp),
            )
        }
        Text(
            text = stringResource(R.string.profile_title),
            style = MaterialTheme.typography.headlineLarge,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onBackground,
            modifier = Modifier.weight(1f),
        )
        NexusIconButton(
            icon = Icons.Default.WorkspacePremium,
            contentDescription = stringResource(R.string.cd_nexus_pro),
            onClick = onGoPro,
            tint = MaterialTheme.nexus.attention,
        )
        NexusIconButton(
            icon = Icons.Default.Settings,
            contentDescription = stringResource(R.string.cd_settings),
            onClick = onSettings,
        )
    }
}

@Composable
private fun ProfileStats(uiState: ProfileUiState) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        AnimatedStatCard(
            value = uiState.applicationsCount,
            label = stringResource(R.string.profile_stat_applied),
            icon = Icons.Default.Work,
            modifier = Modifier.weight(1f),
        )
        AnimatedStatCard(
            value = uiState.certificationsCount,
            label = stringResource(R.string.profile_stat_certs),
            icon = Icons.Default.EmojiEvents,
            modifier = Modifier.weight(1f),
        )
    }
    Spacer(modifier = Modifier.height(12.dp))
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        AnimatedStatCard(
            value = uiState.streakDays,
            label = stringResource(R.string.profile_stat_streak),
            icon = Icons.Default.LocalFireDepartment,
            modifier = Modifier.weight(1f),
        )
        AnimatedStatCard(
            value = uiState.offersCount,
            label = stringResource(R.string.profile_stat_offers),
            icon = Icons.Default.Work,
            modifier = Modifier.weight(1f),
        )
    }
}

@Composable
private fun ProfileSkillsSection(
    ratedSkills: List<Skill>,
    allSkills: List<Skill>,
    declared: List<String>,
    suggestions: List<String>,
    onSaveSkills: (List<String>) -> Unit,
) {
    var showEditor by remember { mutableStateOf(false) }
    Spacer(modifier = Modifier.height(28.dp))
    SectionHeader(
        title = stringResource(R.string.profile_skills),
        index = "01",
        meta = ratedSkills.size.toString().padStart(2, '0'),
        actionText = stringResource(R.string.profile_skills_edit),
        onAction = { showEditor = true },
    )
    if (showEditor) {
        SkillEditorDialog(
            declared = declared,
            suggestions = suggestions,
            onDismiss = { showEditor = false },
            onSave = { names ->
                onSaveSkills(names)
                showEditor = false
            },
        )
    }
    Spacer(modifier = Modifier.height(14.dp))
    if (ratedSkills.size >= 3) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(MaterialTheme.colorScheme.surfaceContainerLow)
                .hairline(
                    color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f),
                    cornerRadiusDp = 24f,
                )
                .padding(horizontal = 8.dp, vertical = 10.dp),
        ) {
            SkillRadarChart(
                skills = ratedSkills.take(6).map { it.name to (it.proficiency / 3f) },
                modifier = Modifier.fillMaxWidth().height(280.dp),
            )
        }
    } else {
        Text(
            text = if (allSkills.isEmpty()) {
                stringResource(R.string.profile_skills_empty)
            } else {
                stringResource(R.string.profile_skills_need_three)
            },
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.fillMaxWidth(),
        )
        if (allSkills.isNotEmpty()) {
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = allSkills.take(8).joinToString(" · ") { it.name },
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun ProfileAchievementsSection(
    achievements: List<Achievement>,
    onAchievements: () -> Unit,
) {
    Spacer(modifier = Modifier.height(28.dp))
    SectionHeader(
        title = stringResource(R.string.profile_achievements),
        index = "02",
        actionText = stringResource(R.string.profile_view_all),
        onAction = onAchievements,
    )
    Spacer(modifier = Modifier.height(14.dp))
    if (achievements.isEmpty()) {
        NexusCard(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(role = Role.Button, onClick = onAchievements),
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = Icons.Default.EmojiEvents,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.55f),
                    modifier = Modifier.size(18.dp),
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = stringResource(R.string.profile_achievements_empty),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f),
                )
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
                    modifier = Modifier.size(18.dp),
                )
            }
        }
    } else {
        NexusCard(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(role = Role.Button, onClick = onAchievements),
        ) {
            Column(modifier = Modifier.padding(vertical = 4.dp)) {
                achievements.forEachIndexed { index, achievement ->
                    AchievementPreviewRow(achievement = achievement)
                    if (index != achievements.lastIndex) {
                        HorizontalDivider(
                            modifier = Modifier.padding(start = 46.dp, end = 16.dp),
                            thickness = 1.dp,
                            color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ProfileToolkitSection(toolkit: List<ToolkitEntry>) {
    Spacer(modifier = Modifier.height(28.dp))
    SectionHeader(
        title = stringResource(R.string.profile_nexus_toolkit),
        index = "03",
        meta = toolkit.size.toString().padStart(2, '0'),
    )
    Spacer(modifier = Modifier.height(14.dp))
    NexusCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(vertical = 6.dp)) {
            toolkit.forEachIndexed { index, entry ->
                ToolkitRow(
                    icon = entry.icon,
                    title = entry.title,
                    subtitle = entry.subtitle,
                    onClick = entry.onClick,
                )
                if (index != toolkit.lastIndex) {
                    HorizontalDivider(
                        modifier = Modifier.padding(start = 48.dp, end = 16.dp),
                        thickness = 1.dp,
                        color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f),
                    )
                }
            }
        }
    }
}

